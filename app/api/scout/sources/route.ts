import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

async function getAdmin(request: NextRequest) {
  const token = request.headers
    .get("authorization")
    ?.replace(/^Bearer\s+/i, "");

  if (!token) return null;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

  if (!url || !anonKey || !serviceKey) return null;

  const authClient = createClient(url, anonKey);
  const { data: userData, error: authError } =
    await authClient.auth.getUser(token);

  if (authError || !userData.user) return null;

  const adminClient = createClient(url, serviceKey);

  const { data: profile, error } = await adminClient
    .from("profiles")
    .select("role")
    .eq("id", userData.user.id)
    .single();

  if (error || profile?.role !== "admin") return null;

  return adminClient;
}

export async function GET(request: NextRequest) {
  const supabase = await getAdmin(request);

  if (!supabase) {
    return NextResponse.json(
      { success: false, message: "غير مصرح بالدخول" },
      { status: 401 }
    );
  }

  const { data, error } = await supabase
    .from("discovery_sources")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true, sources: data });
}

export async function POST(request: NextRequest) {
  const supabase = await getAdmin(request);

  if (!supabase) {
    return NextResponse.json(
      { success: false, message: "غير مصرح بالدخول" },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();

    const name = String(body.name || "").trim();
    const url = String(body.url || "").trim();
    const platform = String(body.platform || "").trim();

    if (!name || !url || !platform) {
      return NextResponse.json(
        { success: false, message: "يرجى إدخال الاسم والرابط والمنصة" },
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

    const { data, error } = await supabase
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

    if (error) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, source: data });
  } catch {
    return NextResponse.json(
      { success: false, message: "تعذر معالجة الطلب" },
      { status: 400 }
    );
  }
    }
