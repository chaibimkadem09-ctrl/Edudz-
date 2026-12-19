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

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const apiKey = process.env.GEMINI_API_KEY;

    if (!url || !anon || !service || !apiKey) {
      return NextResponse.json(
        { success: false, message: "إعدادات الاتصال غير مكتملة." },
        { status: 500 }
      );
    }

    const supabase = createClient(url, anon);
    const { data: userData, error: userError } =
      await supabase.auth.getUser(token);

    if (userError || !userData.user) {
      return NextResponse.json(
        { success: false, message: "جلسة الدخول غير صالحة." },
        { status: 401 }
      );
    }

    const admin = createClient(url, service);
    const { data: profile } = await admin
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

    const response = await fetch(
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
              role: "user",
              parts: [{ text: "أجب باللغة العربية بكلمة: OK" }],
            },
          ],
          generationConfig: {
            maxOutputTokens: 100,
            temperature: 0.2,
          },
        }),
        signal: AbortSignal.timeout(25000),
        cache: "no-store",
      }
    );

    const raw = await response.text();

    let result: any;
    try {
      result = JSON.parse(raw);
    } catch {
      return NextResponse.json({
        success: false,
        message: "استجابة Google ليست بصيغة JSON.",
        details: raw.slice(0, 500),
      });
    }

    if (!response.ok) {
      return NextResponse.json({
        success: false,
        status: response.status,
        message: result?.error?.message || "فشل طلب Gemini.",
      });
    }

    const candidates = result?.candidates || [];
    const answer = candidates
      .flatMap((candidate: any) => candidate?.content?.parts || [])
      .map((part: any) => part.text || "")
      .join("")
      .trim();

    if (!answer) {
      return NextResponse.json({
        success: false,
        message: "لم يُرجع Gemini إجابة نصية.",
        details: {
          candidateCount: candidates.length,
          finishReason: candidates[0]?.finishReason || null,
          promptFeedback: result?.promptFeedback || null,
          model: result?.modelVersion || MODEL,
        },
      });
    }

    return NextResponse.json({
      success: true,
      message: "اتصال Gemini ناجح والإجابة وصلت.",
      answer,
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
