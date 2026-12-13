import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function getClients() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !anonKey || !serviceKey) {
    throw new Error("إعدادات Supabase غير مكتملة.");
  }

  return {
    authClient: createClient(url, anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }),
    adminClient: createClient(url, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }),
  };
}

function validUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function educationalContent(title: string, description: string) {
  const text = `${title} ${description}`.toLowerCase();

  const terms = [
    "درس", "تمرين", "تمارين", "اختبار", "فرض",
    "موضوع", "تصحيح", "رياضيات", "فيزياء",
    "علوم", "تعليم", "مذكرة", "منهاج",
    "education", "lesson", "exercise", "exam",
    "school", "curriculum", "mathematics"
  ];

  return terms.some(term => text.includes(term));
}

export async function POST(request: NextRequest) {
  try {
    const authorization = request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        { success: false, message: "يجب تسجيل الدخول." },
        { status: 401 }
      );
    }

    const token = authorization.slice(7).trim();
    const { authClient, adminClient } = getClients();

    const { data: authData, error: authError } =
      await authClient.auth.getUser(token);

    if (authError || !authData.user) {
      return NextResponse.json(
        { success: false, message: "جلسة الدخول غير صالحة." },
        { status: 401 }
      );
    }

    const { data: profile, error: profileError } = await adminClient
      .from("profiles")
      .select("role")
      .eq("id", authData.user.id)
      .maybeSingle();

    if (profileError || !profile || profile.role !== "admin") {
      return NextResponse.json(
        { success: false, message: "ليس لديك صلاحية تنفيذ هذه العملية." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const results = Array.isArray(body.results) ? body.results : [];

    if (results.length === 0) {
      return NextResponse.json({
        success: true,
        saved: 0,
        rejected: 0,
        message: "لا توجد نتائج للحفظ."
      });
    }

    const records = [];
    let rejected = 0;

    for (const item of results) {
      const title = String(item.title || "").trim();
      const sourceUrl = String(
        item.url || item.source_url || ""
      ).trim();
      const description = String(
        item.content || item.description || ""
      ).trim();

      if (
        title.length < 4 ||
        !validUrl(sourceUrl) ||
        !educationalContent(title, description)
      ) {
        rejected++;
        continue;
      }

      const hostname = new URL(sourceUrl).hostname;

      records.push({
        title: title.slice(0, 500),
        source_url: sourceUrl,
        description: description.slice(0, 5000),
        platform: hostname,
        stage: body.stage || null,
        level: body.level || null,
        subject: body.subject || null,
        resource_type: body.task || "مورد تعليمي",
        rights_status: "pending",
        review_status: "pending"
      });
    }

    if (records.length === 0) {
      return NextResponse.json({
        success: true,
        saved: 0,
        rejected,
        message: "لم يتم العثور على موارد مستوفية للشروط."
      });
    }

    const { data, error } = await adminClient
      .from("discovered_resources")
      .upsert(records, {
        onConflict: "source_url",
        ignoreDuplicates: true
      })
      .select("id");

    if (error) {
      console.error("EduDz save error:", error.message);

      return NextResponse.json(
        {
          success: false,
          message: "تعذر حفظ الموارد."
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      saved: data?.length || 0,
      rejected,
      message: "تم حفظ الموارد المقبولة للفحص."
    });

  } catch (error) {
    console.error("EduDz save error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "حدث خطأ أثناء معالجة الموارد."
      },
      { status: 500 }
    );
  }
      }
