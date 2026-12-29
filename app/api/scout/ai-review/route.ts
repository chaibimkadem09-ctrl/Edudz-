import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MODEL = "gemini-3.8-flash";
const BATCH_SIZE = 1;
const REQUEST_TIMEOUT = 20000;
const MAX_RETRIES = 1;

function getClients() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const gemini = process.env.GEMINI_API_KEY;

  if (!url || !anon || !service || !gemini) {
    throw new Error("إعدادات الاتصال غير مكتملة.");
  }

  return {
    auth: createClient(url, anon),
    db: createClient(url, service),
    gemini,
  };
}

async function checkAdmin(request: NextRequest) {
  const authorization = request.headers.get("authorization");

  if (!authorization?.startsWith("Bearer ")) return null;

  const { auth, db } = getClients();

  const { data, error } = await auth.auth.getUser(
    authorization.slice(7).trim()
  );

  if (error || !data.user) return null;

  const { data: profile } = await db
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();

  return profile?.role === "admin" ? db : null;
}

function isRetryableStatus(status: number) {
  return [429, 500, 502, 503, 504].includes(status);
}

async function reviewWithGemini(item: any, apiKey: string) {
  const prompt = `
أنت خبير في مراجعة الموارد التعليمية لمنصة EduDz الجزائرية.

حلل المورد التالي:
العنوان: ${item.title || ""}
الوصف: ${item.description || ""}
المرحلة: ${item.stage || ""}
المستوى: ${item.level || ""}
المادة: ${item.subject || ""}
النوع: ${item.resource_type || ""}
المصدر: ${item.source_url || ""}

قيّم مدى ارتباطه بالتعليم وملاءمته وجودة معلوماته واحتمال تكراره.

تعليمات:
- لا تفترض أنك اطلعت على الملف نفسه.
- لا تخترع معلومات أو تراخيص.
- لا تعتبر توفر المورد مجاناً إذناً بإعادة نشره.
- إذا كانت المعلومات غير كافية اختر pending.

أعد JSON فقط:
{
  "decision": "approved أو rejected أو pending",
  "educational_score": 0,
  "reason": "سبب مختصر باللغة العربية"
}
`;

  let lastError = "تعذر الاتصال بخدمة Gemini.";

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const controller = new AbortController();

    const timeout = setTimeout(
      () => controller.abort(),
      REQUEST_TIMEOUT
    );

    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.1,
              maxOutputTokens: 300,
              responseMimeType: "application/json",
            },
          }),
          signal: controller.signal,
          cache: "no-store",
        }
      );

      const raw = await response.text();

      let result: any;

      try {
        result = JSON.parse(raw);
      } catch {
        throw new Error(
          `استجابة Gemini غير صالحة (HTTP ${response.status}).`
        );
      }

      if (!response.ok) {
        const message =
          result?.error?.message ||
          `Gemini HTTP ${response.status}`;

        if (
          isRetryableStatus(response.status) &&
          attempt < MAX_RETRIES
        ) {
          lastError = message;
          await new Promise((resolve) =>
            setTimeout(resolve, 2500)
          );
          continue;
        }

        throw new Error(message);
      }

      const answer = result?.candidates?.[0]?.content?.parts
        ?.map((part: any) => part.text || "")
        .join("")
        .trim();

      if (!answer) {
        throw new Error(
          "لم يُرجع Gemini نتيجة للمراجعة."
        );
      }

      let parsed: any;

      try {
        parsed = JSON.parse(answer);
      } catch {
        throw new Error(
          "تعذر تحليل نتيجة Gemini بصيغة JSON."
        );
      }

      if (
        !["approved", "rejected", "pending"].includes(
          parsed.decision
        )
      ) {
        throw new Error("نتيجة المراجعة غير صالحة.");
      }

      const score = Number(parsed.educational_score);

      return {
        decision: parsed.decision,
        score: Number.isFinite(score)
          ? Math.max(0, Math.min(100, score))
          : 0,
        reason: String(
          parsed.reason || "لم يقدم النموذج سبباً."
        ),
        modelVersion:
          result?.modelVersion || MODEL,
      };
    } catch (error) {
      const message =
        error instanceof Error
          ? error.name === "AbortError"
            ? "انتهت مهلة الاتصال بخدمة Gemini."
            : error.message
          : "تعذر الاتصال بخدمة Gemini.";

      lastError = message;

      const retryable =
        error instanceof Error &&
        (error.name === "AbortError" ||
          error.name === "TypeError");

      if (retryable && attempt < MAX_RETRIES) {
        await new Promise((resolve) =>
          setTimeout(resolve, 2500)
        );
        continue;
      }

      throw new Error(lastError);
    } finally {
      clearTimeout(timeout);
    }
  }

  throw new Error(lastError);
}

function validSourceUrl(value: string) {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" ||
      url.protocol === "http:"
    );
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  try {
    const db = await checkAdmin(request);

    if (!db) {
      return NextResponse.json(
        {
          success: false,
          message: "صلاحيات المدير مطلوبة.",
        },
        { status: 403 }
      );
    }

    const { gemini } = getClients();

    const { data: resources, error } = await db
      .from("discovered_resources")
      .select("*")
      .eq("review_status", "pending")
      .is("ai_reviewed_at", null)
      .order("discovered_at", { ascending: true })
      .limit(BATCH_SIZE);

    if (error) throw error;

    const results = {
      reviewed: 0,
      approved: 0,
      rejected: 0,
      pending: 0,
      errors: 0,
    };

    const details: any[] = [];

    for (const item of resources || []) {
      try {
        const review = await reviewWithGemini(
          item,
          gemini
        );

        const rightsVerified =
          item.rights_status === "verified" &&
          Boolean(item.license);

        const finalStatus =
          review.decision === "approved" &&
          !rightsVerified
            ? "pending"
            : review.decision;

        if (
          finalStatus === "approved" &&
          !validSourceUrl(item.source_url)
        ) {
          throw new Error("رابط المصدر غير صالح.");
        }

        const { error: updateError } = await db
          .from("discovered_resources")
          .update({
            review_status: finalStatus,
            ai_reviewed_at: new Date().toISOString(),
          })
          .eq("id", item.id)
          .eq("review_status", "pending")
          .is("ai_reviewed_at", null);

        if (updateError) throw updateError;

        results.reviewed++;

        if (finalStatus === "approved") {
          results.approved++;
        } else if (finalStatus === "rejected") {
          results.rejected++;
        } else {
          results.pending++;
        }

        details.push({
          id: item.id,
          title: item.title,
          decision: finalStatus,
          score: review.score,
          reason: review.reason,
          rightsVerified,
          modelVersion: review.modelVersion,
        });
      } catch (error) {
        results.errors++;

        details.push({
          id: item.id,
          title: item.title,
          error:
            error instanceof Error
              ? error.message
              : "تعذرت المراجعة.",
        });
      }
    }

    const { count, error: countError } = await db
      .from("discovered_resources")
      .select("*", { count: "exact", head: true })
      .eq("review_status", "pending")
      .is("ai_reviewed_at", null);

    if (countError) throw countError;

    return NextResponse.json({
      success: true,
      message: "انتهت دفعة المراجعة الذكية.",
      results,
      remaining: count || 0,
      batchSize: BATCH_SIZE,
      model: MODEL,
      details,
    });
  } catch (error) {
    console.error("EduDz AI Review Error:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "حدث خطأ أثناء المراجعة.",
      },
      { status: 500 }
    );
  }
}
