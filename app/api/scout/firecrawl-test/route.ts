import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 20;

export async function POST(request: NextRequest) {
  try {
    // التحقق من هوية المدير
    const token = request.headers
      .get("authorization")
      ?.replace(/^Bearer\s+/i, "");

    if (!token) {
      return NextResponse.json(
        { success: false, message: "يرجى تسجيل الدخول" },
        { status: 401 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !anonKey || !serviceKey) {
      return NextResponse.json(
        { success: false, message: "إعدادات Supabase غير مكتملة" },
        { status: 500 }
      );
    }

    const authClient = createClient(supabaseUrl, anonKey);
    const adminClient = createClient(supabaseUrl, serviceKey);

    const { data, error } = await authClient.auth.getUser(token);

    if (error || !data.user) {
      return NextResponse.json(
        { success: false, message: "جلسة الدخول غير صالحة" },
        { status: 401 }
      );
    }

    const { data: profile, error: profileError } = await adminClient
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .maybeSingle();

    if (profileError || profile?.role !== "admin") {
      return NextResponse.json(
        { success: false, message: "غير مصرح بالدخول" },
        { status: 403 }
      );
    }

    // قراءة المفتاح الموجود مسبقاً في Vercel
    const apiKey = process.env.FIRECRAWL_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        {
          success: false,
          message: "FIRECRAWL_API_KEY غير متاح للخادم",
        },
        { status: 500 }
      );
    }

    // اختبار الاتصال الحقيقي
    const response = await fetch(
      "https://api.firecrawl.dev/v2/search",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query: "site:education.gov.dz التعليم في الجزائر",
          limit: 1,
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      }
    );

    const result = await response.json().catch(() => ({}));

    if (response.status === 401 || response.status === 403) {
      return NextResponse.json({
        success: false,
        message: "المفتاح غير صالح أو غير مصرح له",
        status_code: response.status,
      });
    }

    if (response.status === 402) {
      return NextResponse.json({
        success: false,
        message: "رصيد الخدمة غير كافٍ أو الخطة لا تسمح بالطلب",
        status_code: 402,
      });
    }

    if (response.status === 429) {
      return NextResponse.json({
        success: false,
        message: "تم تجاوز حد الطلبات المسموح به",
        status_code: 429,
      });
    }

    if (!response.ok) {
      return NextResponse.json({
        success: false,
        message: "فشل طلب الاختبار",
        status_code: response.status,
      });
    }

    return NextResponse.json({
      success: true,
      message: "المفتاح صالح والاتصال بـ Firecrawl ناجح",
      results_found: Array.isArray(result.data)
        ? result.data.length
        : 0,
      service: "Firecrawl",
    });

  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "خطأ غير معروف أثناء الاختبار",
      },
      { status: 500 }
    );
  }
}
