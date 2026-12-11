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

async function getAdmin(request: NextRequest) {
  const authorization = request.headers.get("authorization");

  if (!authorization?.startsWith("Bearer ")) {
    return { client: null, error: "رمز الدخول غير موجود" };
  }

  const token = authorization.slice(7).trim();

  if (!token) {
    return { client: null, error: "رمز الدخول فارغ" };
  }

  const { authClient, adminClient } = getClients();

  const { data, error } = await authClient.auth.getUser(token);

  if (error || !data.user) {
    return { client: null, error: "جلسة الدخول غير صالحة، سجل الدخول مجددًا" };
  }

  const { data: profile, error: profileError } = await adminClient
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();

  if (profileError) {
    return { client: null, error: "تعذر التحقق من صلاحيات الحساب" };
  }

  if (profile?.role !== "admin") {
    return { client: null, error: "هذا الحساب لا يملك صلاحية المشرف" };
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
      .from("discovery_sources")
      .select("*")
      .order("created_at", { ascending: false });

    if (dbError) {
      return NextResponse.json(
        { success: false, message: dbError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      sources: data || [],
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : "خطأ غير معروف",
      },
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

    const name = String(body.name || "").trim();
    const url = String(body.url || "").trim();
    const platform = String(body.platform || "").trim();

    if (!name || !url || !platform) {
      return NextResponse.json(
        { success: false, message: "يرجى إدخال البيانات المطلوبة" },
        { status: 400 }
      );
    }

    try {
      new URL(url);
    } catch {
      return NextResponse.json(
        { success: false, message: "الرابط غير صالح" },
        { status: 400 }
      );
    }

    const { data, error: insertError } = await client
      .from("discovery_sources")
      .insert({
        id: crypto.randomUUID(),
        name,
        url,
        platform,
        description: body.description || null,
        source_type: body.source_type || "website",
        is_enabled: true,
        requires_permission: body.requires_permission ?? false,
        check_frequency: body.check_frequency || "daily",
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
      message: "تمت إضافة المصدر بنجاح",
      source: data,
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
