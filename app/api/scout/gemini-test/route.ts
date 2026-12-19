import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MODEL = "gemini-3.8-flash";

export async function POST(request: NextRequest) {
  try {
    const token = request.headers
      .get("authorization")
      ?.replace(/^Bearer\s+/i, "");

    if (!token) {
      return NextResponse.json(
        { success: false, message: "غير مصرح بالدخول." },
        { status: 401 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const apiKey = process.env.GEMINI_API_KEY;

    if (!supabaseUrl || !anonKey || !serviceKey) {
      return NextResponse.json(
        { success: false, message: "إعدادات Supabase غير مكتملة." },
        { status: 500 }
      );
    }

    if (!apiKey) {
      return NextResponse.json(
        { success: false, message: "مفتاح Gemini غير موجود في Vercel." },
        { status: 500 }
      );
    }

    const supabase = createClient(supabaseUrl, anonKey);

    const { data: userData, error: userError } =
      await supabase.auth.getUser(token);

    if (userError || !userData.user) {
      return NextResponse.json(
        { success: false, message: "جلسة الدخول غير صالحة." },
        { status: 401 }
      );
    }

    const adminClient = createClient(supabaseUrl, serviceKey);

    const { data: profile, error: profileError } = await adminClient
      .from("profiles")
      .select("role")
      .eq("id", userData.user.id)
      .single();

    if (profileError || profile?.role !== "admin") {
      return NextResponse.json(
        { success: false, message: "هذه العملية للمشرف فقط." },
        { status: 403 }
      );
    }

    let response: Response | null = null;
    let result: any = null;

    for (let attempt = 1; attempt <= 3; attempt++) {
      response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [{ text: "أجب بكلمة OK فقط." }],
              },
            ],
            generationConfig: {
              maxOutputTokens: 20,
            },
          }),
          signal: AbortSignal.timeout(25000),
          cache: "no-store",
        }
      );

      const raw = await response.text();

      try {
        result = raw ? JSON.parse(raw) : {};
      } catch {
        result = { error: { message: "استجابة غير مفهومة من Google." } };
      }

      if (response.ok || ![429, 500, 502, 503, 504].includes(response.status)) {
        break;
      }

      if (attempt < 3) {
        await new Promise((resolve) =>
          setTimeout(resolve, attempt * 1500)
        );
      }
    }

    if (!response?.ok) {
      return NextResponse.json(
        {
          success: false,
          status: response?.status || 500,
          message:
            result?.error?.message ||
            `فشل اتصال Gemini. رمز الخطأ: ${response?.status}`,
        },
        { status: 502 }
      );
    }

    const answer =
      result?.candidates?.[0]?.content?.parts
        ?.map((part: any) => part.text || "")
        .join("") || "";

    return NextResponse.json({
      success: Boolean(answer),
      message: answer
        ? "اتصال Gemini ناجح."
        : "تم الاتصال لكن لم تصل إجابة.",
      model: result.modelVersion || MODEL,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        message:
          error?.name === "TimeoutError"
            ? "انتهت مهلة الاتصال بـ Gemini."
            : "تعذر الاتصال بالخادم.",
      },
      { status: 500 }
    );
  }
}
