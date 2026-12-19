import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const token = request.headers
      .get("authorization")
      ?.replace("Bearer ", "");

    if (!token) {
      return NextResponse.json(
        { success: false, message: "غير مصرح بالدخول." },
        { status: 401 }
      );
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    const { data: userData, error: userError } =
      await supabase.auth.getUser(token);

    if (userError || !userData.user) {
      return NextResponse.json(
        { success: false, message: "جلسة الدخول غير صالحة." },
        { status: 401 }
      );
    }

    const adminClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    const { data: profile } = await adminClient
      .from("profiles")
      .select("role")
      .eq("id", userData.user.id)
      .single();

    if (profile?.role !== "admin") {
      return NextResponse.json(
        { success: false, message: "هذه العملية للمشرف فقط." },
        { status: 403 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json({
        success: false,
        message: "مفتاح GEMINI_API_KEY غير موجود في إعدادات Vercel.",
      });
    }

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",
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
        signal: AbortSignal.timeout(20000),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return NextResponse.json({
        success: false,
        message: `فشل اتصال Gemini. رمز الخطأ: ${response.status}`,
      });
    }

    const answer =
      result.candidates?.[0]?.content?.parts?.[0]?.text || "";

    return NextResponse.json({
      success: Boolean(answer),
      message: answer
        ? "اتصال Gemini ناجح."
        : "تم الاتصال لكن لم تصل إجابة.",
      model: result.modelVersion || "gemini-3.8-flash",
    });
  } catch {
    return NextResponse.json(
      {
        success: false,
        message: "تعذر الاتصال. تحقق من إعدادات الخادم والاتصال.",
      },
      { status: 500 }
    );
  }
}
