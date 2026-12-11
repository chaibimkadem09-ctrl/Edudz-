import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function getAdmin(request: NextRequest) {
  const token = request.headers
    .get("authorization")
    ?.replace(/^Bearer\s+/i, "");

  if (!token) {
    return { client: null, error: "يرجى تسجيل الدخول" };
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !anonKey || !serviceKey) {
    return { client: null, error: "إعدادات الخادم غير مكتملة" };
  }

  const authClient = createClient(url, anonKey);
  const adminClient = createClient(url, serviceKey);

  const { data: userData, error: authError } =
    await authClient.auth.getUser(token);

  if (authError || !userData.user) {
    return { client: null, error: "جلسة الدخول غير صالحة" };
  }

  const { data: profile, error: profileError } =
    await adminClient
      .from("profiles")
      .select("role")
      .eq("id", userData.user.id)
      .maybeSingle();

  if (profileError || profile?.role !== "admin") {
    return { client: null, error: "غير مصرح بالدخول" };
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
      .from("discovery_runs")
      .select("*")
      .order("started_at", { ascending: false })
      .limit(50);

    if (dbError) {
      return NextResponse.json(
        { success: false, message: dbError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      runs: data || [],
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "حدث خطأ أثناء تحميل سجل البحث" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { client, error } = await getAdmin(request);

    if (!client) {
      return NextResponse.json(
        { success: false, message: error },
        { status: 401 }
      );
    }

    const body = await request.json();
    const sourceId = body.source_id || null;

    if (sourceId) {
      const { data: source, error: sourceError } = await client
        .from("discovery_sources")
        .select("id")
        .eq("id", sourceId)
        .maybeSingle();

      if (sourceError || !source) {
        return NextResponse.json(
          { success: false, message: "المصدر غير موجود" },
          { status: 400 }
        );
      }
    }

    const { data, error: insertError } = await client
      .from("discovery_runs")
      .insert({
        id: crypto.randomUUID(),
        source_id: sourceId,
        status: "pending",
        resources_found: 0,
        started_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (insertError) {
      return NextResponse.json(
        { success: false, message: insertError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "تم تسجيل عملية البحث",
      run: data,
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "تعذر تسجيل عملية البحث" },
      { status: 500 }
    );
  }
}
export async function GET() {
  return NextResponse.json({
    success: true,
    service: "EduDz Scout",
    status: "online",
    message: "محرك البحث متصل ويعمل"
  });
}
