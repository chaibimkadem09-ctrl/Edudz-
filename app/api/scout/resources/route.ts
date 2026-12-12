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

  const { data: profile } = await adminClient
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();

  if (profile?.role !== "admin") {
    return { client: null, error: "صلاحيات المدير مطلوبة" };
  }

  return { client: adminClient, error: null };
}

export async function GET(request: NextRequest) {
  try {
    const { client, error } = await getAdmin(request);

    if (!client) {
      return NextResponse.json(
        { success: false, message: error },
        { status: 401 }
      );
    }

    const { data, error: dbError } = await client
      .from("discovered_resources")
      .select("*")
      .order("discovered_at", { ascending: false });

    if (dbError) throw dbError;

    return NextResponse.json({
      success: true,
      resources: data || [],
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : "حدث خطأ",
      },
      { status: 500 }
    );
  }
}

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

    const { data: resource, error: fetchError } = await client
      .from("discovered_resources")
      .select("id, source_url")
      .eq("id", id)
      .single();

    if (fetchError || !resource) {
      throw fetchError || new Error("المورد غير موجود");
    }

    const { error: updateError } = await client
      .from("discovered_resources")
      .update({ review_status: status })
      .eq("id", id);

    if (updateError) throw updateError;

    return NextResponse.json({
      success: true,
      message: status === "approved"
        ? "تم قبول المورد. يبقى غير منشور حتى التحقق من حقوق استخدامه."
        : "تم تحديث حالة المورد",
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : "حدث خطأ أثناء التحديث",
      },
      { status: 500 }
    );
  }
}
