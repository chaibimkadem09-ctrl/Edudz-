import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function getClients() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !anonKey || !serviceKey) {
    throw new Error("إعدادات Supabase غير مكتملة");
  }

  return {
    authClient: createClient(url, anonKey),
    adminClient: createClient(url, serviceKey),
  };
}

async function getAdmin(request: NextRequest) {
  const authorization = request.headers.get("authorization");

  if (!authorization?.startsWith("Bearer ")) {
    return { client: null, error: "رمز الدخول غير موجود" };
  }

  const { authClient, adminClient } = getClients();

  const { data, error } = await authClient.auth.getUser(
    authorization.slice(7).trim()
  );

  if (error || !data.user) {
    return { client: null, error: "جلسة الدخول غير صالحة" };
  }

  const { data: profile, error: profileError } = await adminClient
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();

  if (profileError || profile?.role !== "admin") {
    return { client: null, error: "صلاحيات المدير مطلوبة" };
  }

  return { client: adminClient, error: null };
}

function validUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function classifyResource(resource: any): "approved" | "rejected" {
  const title = String(resource.title || "").trim();
  const description = String(resource.description || "").trim();
  const sourceUrl = String(resource.source_url || "").trim();

  if (
    title.length < 4 ||
    !validUrl(sourceUrl)
  ) {
    return "rejected";
  }

  const text = `${title} ${description}`.toLowerCase();

  const terms = [
    "درس", "تمرين", "تمارين", "اختبار", "فرض",
    "موضوع", "تصحيح", "رياضيات", "فيزياء",
    "علوم", "تعليم", "مذكرة", "منهاج",
    "بيداغوجيا", "تربية",
    "education", "lesson", "exercise", "exam",
    "school", "curriculum", "mathematics"
  ];

  return terms.some(term => text.includes(term))
    ? "approved"
    : "rejected";
}

async function publishResource(client: any, item: any) {
  const sourceUrl = String(item.source_url || "").trim();

  if (!validUrl(sourceUrl)) {
    return false;
  }

  const { data: existing, error: findError } = await client
    .from("resources")
    .select("id")
    .eq("source_url", sourceUrl)
    .maybeSingle();

  if (findError) {
    throw findError;
  }

  const record = {
    title: String(item.title || "").slice(0, 500),
    source_name: String(item.platform || "المصدر الأصلي").slice(0, 200),
    description: String(item.description || "").slice(0, 2000),
    stage: item.stage || null,
    level: item.level || null,
    subject: item.subject || null,
    resource_type: item.resource_type || "مورد تعليمي",
    source_url: sourceUrl,
    file_url: null,
    is_published: true,
  };

  if (existing) {
    const { error } = await client
      .from("resources")
      .update(record)
      .eq("id", existing.id);

    if (error) throw error;
  } else {
    const { error } = await client
      .from("resources")
      .insert(record);

    if (error) throw error;
  }

  return true;
}

// جلب الموارد ومعالجة الموارد المعلقة آلياً
export async function GET(request: NextRequest) {
  try {
    const { client, error } = await getAdmin(request);

    if (!client) {
      return NextResponse.json(
        { success: false, message: error },
        { status: 401 }
      );
    }

    const { data: pending, error: pendingError } = await client
      .from("discovered_resources")
      .select("*")
      .eq("review_status", "pending")
      .limit(50);

    if (pendingError) throw pendingError;

    let approved = 0;
    let rejected = 0;
    let published = 0;

    for (const item of pending || []) {
      const status = classifyResource(item);

      const { error: updateError } = await client
        .from("discovered_resources")
        .update({ review_status: status })
        .eq("id", item.id);

      if (updateError) throw updateError;

      if (status === "approved") {
        approved++;

        // ننشر بيانات المورد ورابط مصدره الأصلي فقط.
        // لا ننسخ الملفات الخارجية ولا نستضيفها.
        const publishedSuccessfully = await publishResource(
          client,
          item
        );

        if (publishedSuccessfully) published++;
      } else {
        rejected++;
      }
    }

    const { data, error: dbError } = await client
      .from("discovered_resources")
      .select("*")
      .order("discovered_at", { ascending: false });

    if (dbError) throw dbError;

    return NextResponse.json({
      success: true,
      resources: data || [],
      automatic_review: {
        approved,
        rejected,
        published,
      },
    });

  } catch (error) {
    console.error("EduDz resources GET error:", error);

    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : "حدث خطأ",
      },
      { status: 500 }
    );
  }
}

// قبول أو رفض مورد يدوياً من لوحة الإدارة
export async function PATCH(request: NextRequest) {
  try {
    const { client, error } = await getAdmin(request);

    if (!client) {
      return NextResponse.json(
        { success: false, message: error },
        { status: 401 }
      );
    }

    const body = await request.json();
    const id = String(body.id || "");
    const status = String(body.review_status || "");

    if (!id || !["approved", "rejected", "pending"].includes(status)) {
      return NextResponse.json(
        { success: false, message: "بيانات غير صالحة" },
        { status: 400 }
      );
    }

    const { data: item, error: findError } = await client
      .from("discovered_resources")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (findError) throw findError;

    if (!item) {
      return NextResponse.json(
        { success: false, message: "المورد غير موجود" },
        { status: 404 }
      );
    }

    const { data, error: updateError } = await client
      .from("discovered_resources")
      .update({ review_status: status })
      .eq("id", id)
      .select("id, review_status")
      .maybeSingle();

    if (updateError) throw updateError;

    let published = false;

    if (status === "approved") {
      published = await publishResource(client, item);
    }

    return NextResponse.json({
      success: true,
      resource: data,
      published,
      message: status === "approved"
        ? published
          ? "تم قبول المورد ونشر رابط مصدره في المكتبة"
          : "تم قبول المورد لكن تعذر نشره"
        : status === "rejected"
          ? "تم رفض المورد"
          : "أعيد المورد إلى قائمة الانتظار",
    });

  } catch (error) {
    console.error("EduDz resources PATCH error:", error);

    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error
          ? error.message
          : "حدث خطأ أثناء التحديث",
      },
      { status: 500 }
    );
  }
    }
