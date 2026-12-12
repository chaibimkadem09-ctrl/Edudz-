import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const token = request.headers
      .get("authorization")
      ?.replace(/^Bearer\s+/i, "");

    if (!token) {
      return NextResponse.json(
        { success: false, message: "يرجى تسجيل الدخول" },
        { status: 401 }
      );
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

    const authClient = createClient(url, anon);
    const { data, error } = await authClient.auth.getUser(token);

    if (error || !data.user) {
      return NextResponse.json(
        { success: false, message: "جلسة الدخول غير صالحة" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const results = body.results;

    if (!Array.isArray(results) || results.length === 0) {
      return NextResponse.json(
        { success: false, message: "لا توجد نتائج للحفظ" },
        { status: 400 }
      );
    }

    const rows = results.slice(0, 10)
      .filter((item: any) => item.title && item.url)
      .map((item: any) => ({
        title: String(item.title).slice(0, 500),
        source_url: String(item.url).slice(0, 2000),
        description: String(item.content || "").slice(0, 5000),
        rights_status: "pending",
        review_status: "pending"
      }));

    const adminClient = createClient(url, serviceKey);

    const { error: saveError } = await adminClient
      .from("discovered_resources")
      .upsert(rows, {
        onConflict: "source_url",
        ignoreDuplicates: true
      });

    if (saveError) {
      console.error(saveError);
      return NextResponse.json(
        { success: false, message: "تعذر حفظ النتائج" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "تم حفظ النتائج للمراجعة بنجاح"
    });

  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { success: false, message: "حدث خطأ أثناء الحفظ" },
      { status: 500 }
    );
  }
}
