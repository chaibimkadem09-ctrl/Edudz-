"use client";

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type Resource = {
  id: string;
  title: string;
  description?: string;
  source_url?: string;
  file_url?: string;
  platform?: string;
  stage?: string;
  level?: string;
  subject?: string;
  resource_type?: string;
  review_status: string;
  rights_status?: string;
};

type ScoutResult = {
  success: boolean;
  message: string;
  resources_found: number;
  sources_checked: number;
  sources_succeeded: number;
  errors: string[];
};

type AIReviewResult = {
  reviewed: number;
  approved: number;
  rejected: number;
  pending: number;
  errors: number;
};

type FirecrawlResult = {
  success: boolean;
  message: string;
  results_found?: number;
  status_code?: number;
};

export default function ScoutPage() {
  const [resources, setResources] = useState<Resource[]>([]);
  const [sources, setSources] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [savingId, setSavingId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [scoutResult, setScoutResult] = useState<ScoutResult | null>(null);

  const [geminiTesting, setGeminiTesting] = useState(false);
  const [geminiMessage, setGeminiMessage] = useState("");
  const [geminiSuccess, setGeminiSuccess] = useState(false);

  const [firecrawlTesting, setFirecrawlTesting] = useState(false);
  const [firecrawlMessage, setFirecrawlMessage] = useState("");
  const [firecrawlSuccess, setFirecrawlSuccess] = useState(false);
  const [firecrawlResult, setFirecrawlResult] =
    useState<FirecrawlResult | null>(null);

  const [aiReviewing, setAiReviewing] = useState(false);
  const [aiReviewMessage, setAiReviewMessage] = useState("");
  const [aiReviewError, setAiReviewError] = useState("");
  const [aiReviewResult, setAiReviewResult] =
    useState<AIReviewResult | null>(null);
  const [aiDetails, setAiDetails] = useState<any[]>([]);

  async function getToken() {
    const { data, error } = await supabase.auth.getSession();

    if (error || !data.session) {
      throw new Error("انتهت جلسة الدخول. يرجى تسجيل الدخول مجدداً.");
    }

    return data.session.access_token;
  }

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const token = await getToken();

      const responses = await Promise.all([
        fetch("/api/scout/resources", {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        }),
        fetch("/api/scout/sources", {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        }),
      ]);

      const resourceText = await responses[0].text();
      const sourceText = await responses[1].text();

      let resourceResult: any;
      let sourceResult: any;

      try {
        resourceResult = JSON.parse(resourceText);
        sourceResult = JSON.parse(sourceText);
      } catch {
        throw new Error("استجابة الخادم غير صالحة.");
      }

      if (!responses[0].ok || !resourceResult.success) {
        throw new Error(resourceResult.message || "تعذر تحميل الموارد.");
      }

      setResources(resourceResult.resources || []);

      if (responses[1].ok && sourceResult.success) {
        setSources(sourceResult.sources || []);
      } else {
        setSources([]);
      }
    } catch (err: any) {
      setError(err.message || "حدث خطأ أثناء تحميل البيانات.");
    } finally {
      setLoading(false);
    }
  }

  async function runScout() {
    if (running) return;

    setRunning(true);
    setMessage("");
    setError("");
    setScoutResult(null);

    try {
      const token = await getToken();

      const response = await fetch("/api/scout/run", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "تعذر تشغيل محرك البحث.");
      }

      const details: ScoutResult = {
        success: Boolean(result.success),
        message: result.message || "انتهت عملية البحث.",
        resources_found: result.resources_found || 0,
        sources_checked: result.sources_checked || 0,
        sources_succeeded: result.sources_succeeded || 0,
        errors: Array.isArray(result.errors) ? result.errors : [],
      };

      setScoutResult(details);
      setMessage(details.message);

      await loadData();
    } catch (err: any) {
      setError(err.message || "حدث خطأ أثناء تشغيل محرك البحث.");
    } finally {
      setRunning(false);
    }
  }

  async function testGemini() {
    if (geminiTesting) return;

    setGeminiTesting(true);
    setGeminiMessage("");
    setGeminiSuccess(false);

    try {
      const token = await getToken();

      const response = await fetch("/api/scout/gemini-test", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "فشل اختبار Gemini.");
      }

      setGeminiSuccess(true);
      setGeminiMessage(
        `${result.message} النموذج: ${result.model || "Gemini"}`
      );
    } catch (err: any) {
      setGeminiSuccess(false);
      setGeminiMessage(err.message || "تعذر اختبار الاتصال.");
    } finally {
      setGeminiTesting(false);
    }
  }
  async function testFirecrawl() {
    if (firecrawlTesting) return;

    setFirecrawlTesting(true);
    setFirecrawlMessage("");
    setFirecrawlSuccess(false);
    setFirecrawlResult(null);

    try {
      const token = await getToken();

      const response = await fetch("/api/scout/firecrawl-test", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      });

      const result = await response.json();

      const details: FirecrawlResult = {
        success: Boolean(result.success),
        message: result.message || "انتهى اختبار Firecrawl.",
        results_found: result.results_found,
        status_code: result.status_code,
      };

      setFirecrawlResult(details);
      setFirecrawlSuccess(details.success);
      setFirecrawlMessage(details.message);

      if (!response.ok || !result.success) {
        setFirecrawlSuccess(false);
      }
    } catch (err: any) {
      setFirecrawlSuccess(false);
      setFirecrawlMessage(
        err.message || "تعذر الاتصال بخدمة Firecrawl."
      );
    } finally {
      setFirecrawlTesting(false);
    }
  }

  async function runAIReview() {
    if (aiReviewing) return;

    setAiReviewing(true);
    setAiReviewMessage("");
    setAiReviewError("");
    setAiReviewResult(null);
    setAiDetails([]);

    try {
      const token = await getToken();

      const response = await fetch("/api/scout/ai-review", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "تعذرت مراجعة الموارد.");
      }

      setAiReviewResult(result.results);
      setAiDetails(result.details || []);
      setAiReviewMessage(result.message || "اكتملت المراجعة الذكية.");

      await loadData();
    } catch (err: any) {
      setAiReviewError(err.message || "حدث خطأ أثناء المراجعة الذكية.");
    } finally {
      setAiReviewing(false);
    }
  }

  async function reviewResource(
    id: string,
    status: "approved" | "rejected"
  ) {
    setSavingId(id);
    setMessage("");
    setError("");

    try {
      const token = await getToken();

      const response = await fetch("/api/scout/resources", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          id,
          review_status: status,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "تعذر تحديث المورد.");
      }

      setMessage(
        status === "approved"
          ? "تم قبول المورد بنجاح."
          : "تم رفض المورد."
      );

      await loadData();
    } catch (err: any) {
      setError(err.message || "حدث خطأ أثناء المراجعة.");
    } finally {
      setSavingId("");
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const pending = resources.filter(
    (r) => r.review_status === "pending"
  );

  const approved = resources.filter(
    (r) => r.review_status === "approved"
  );

  const rejected = resources.filter(
    (r) => r.review_status === "rejected"
  );

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-[#f5f6ef] p-4 md:p-8 text-[#173d32]"
    >
      <div className="max-w-5xl mx-auto">
        <header className="bg-[#173d32] text-white rounded-2xl p-6 mb-6">
          <h1 className="text-3xl font-bold">EduDz Scout</h1>
          <p className="mt-2 text-white/80">
            محرك اكتشاف ومراجعة الموارد التعليمية الجزائرية
          </p>
        </header>

        <section className="bg-white rounded-2xl p-5 mb-6 shadow-sm">
          <h2 className="text-xl font-bold">تشغيل محرك البحث</h2>
          <p className="text-gray-500 text-sm mt-2 mb-4">
            البحث في المصادر المفعّلة واكتشاف موارد تعليمية جديدة.
          </p>

          <button
            onClick={runScout}
            disabled={running || loading || aiReviewing}
            className="bg-[#173d32] hover:bg-[#245b49] text-white px-7 py-4 rounded-xl font-bold disabled:opacity-50"
          >
            {running ? "جار البحث في المصادر..." : "▶ تشغيل البحث الآن"}
          </button>

          {running && (
            <div className="mt-5 bg-green-50 text-green-800 p-4 rounded-xl">
              جار الاتصال بالمصادر وفحص الموارد التعليمية.
            </div>
          )}

          {scoutResult && (
            <div className="mt-5 border border-green-200 rounded-xl p-4">
              <h3 className="font-bold text-lg mb-4">
                نتيجة عملية البحث
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-gray-50 rounded-xl p-4">
                  <p className="text-sm text-gray-500">المصادر المفحوصة</p>
                  <strong className="text-2xl">
                    {scoutResult.sources_checked}
                  </strong>
                </div>

                <div className="bg-gray-50 rounded-xl p-4">
                  <p className="text-sm text-gray-500">المصادر الناجحة</p>
                  <strong className="text-2xl text-green-700">
                    {scoutResult.sources_succeeded}
                  </strong>
                </div>

                <div className="bg-gray-50 rounded-xl p-4">
                  <p className="text-sm text-gray-500">الموارد الجديدة</p>
                  <strong className="text-2xl text-blue-700">
                    {scoutResult.resources_found}
                  </strong>
                </div>
              </div>

              {scoutResult.errors.length > 0 && (
                <div className="mt-4 bg-red-50 text-red-800 p-4 rounded-xl">
                  <h4 className="font-bold mb-2">
                    المصادر التي واجهت أخطاء:
                  </h4>
                  <ul className="list-disc pr-5 space-y-2 text-sm">
                    {scoutResult.errors.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>

        <section className="bg-white rounded-2xl p-5 mb-6 shadow-sm">
          <h2 className="text-xl font-bold mb-2">
            اختبار اتصال Firecrawl
          </h2>

          <p className="text-gray-500 text-sm mb-4">
            التحقق من صلاحية مفتاح الخدمة واتصال الخادم بمحرك Firecrawl.
          </p>

          <button
            onClick={testFirecrawl}
            disabled={firecrawlTesting}
            className="bg-purple-700 hover:bg-purple-800 text-white px-6 py-3 rounded-xl font-bold disabled:opacity-50"
          >
            {firecrawlTesting
              ? "جار اختبار الاتصال..."
              : "اختبار اتصال Firecrawl"}
          </button>

          {firecrawlTesting && (
            <div className="mt-4 bg-purple-50 text-purple-800 p-4 rounded-xl">
              جار الاتصال بخدمة Firecrawl والتحقق من الاستجابة.
            </div>
          )}

          {firecrawlMessage && (
            <div
              className={`mt-4 p-4 rounded-xl font-semibold ${
                firecrawlSuccess
                  ? "bg-green-100 text-green-800"
                  : "bg-red-100 text-red-800"
              }`}
            >
              <p>{firecrawlMessage}</p>

              {firecrawlResult?.success && (
                <p className="mt-2 text-sm">
                  عدد النتائج المسترجعة:{" "}
                  {firecrawlResult.results_found ?? 0}
                </p>
              )}

              {!firecrawlSuccess &&
                firecrawlResult?.status_code && (
                  <p className="mt-2 text-sm">
                    رمز الاستجابة: {firecrawlResult.status_code}
                  </p>
                )}
            </div>
          )}
        </section>

        <section className="bg-white rounded-2xl p-5 mb-6 shadow-sm">
          <h2 className="text-xl font-bold mb-2">
            المراجعة الذكية بواسطة Gemini
          </h2>

          <p className="text-gray-500 text-sm mb-4">
            تحليل الموارد المعلقة وتقييم ملاءمتها وجودتها.
            الموارد التي لم تثبت حقوق استخدامها تبقى قيد المراجعة.
          </p>

          <button
            onClick={runAIReview}
            disabled={
              aiReviewing ||
              running ||
              loading ||
              pending.length === 0
            }
            className="bg-[#b78b43] hover:bg-[#987139] text-white px-6 py-4 rounded-xl font-bold disabled:opacity-50"
          >
            {aiReviewing
              ? "جار تحليل الموارد..."
              : "✦ مراجعة الموارد بالذكاء الاصطناعي"}
          </button>

          {aiReviewing && (
            <div className="mt-4 bg-amber-50 text-amber-800 p-4 rounded-xl">
              يقوم Gemini بتحليل الموارد المعلقة. يرجى الانتظار.
            </div>
          )}

          {aiReviewMessage && (
            <div className="mt-4 bg-green-100 text-green-800 p-4 rounded-xl">
              {aiReviewMessage}
            </div>
          )}

          {aiReviewError && (
            <div className="mt-4 bg-red-100 text-red-800 p-4 rounded-xl">
              {aiReviewError}
            </div>
          )}

          {aiReviewResult && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-5">
              {[
                ["تمت مراجعتها", aiReviewResult.reviewed],
                ["مقبولة", aiReviewResult.approved],
                ["مرفوضة", aiReviewResult.rejected],
                ["تحتاج مراجعة", aiReviewResult.pending],
                ["أخطاء", aiReviewResult.errors],
              ].map(([label, value]) => (
                <div
                  key={String(label)}
                  className="bg-gray-50 rounded-xl p-3"
                >
                  <p className="text-xs text-gray-500">{label}</p>
                  <strong className="text-2xl">{value}</strong>
                </div>
              ))}
            </div>
          )}

          {aiDetails.length > 0 && (
            <div className="mt-5 space-y-3">
              <h3 className="font-bold">تفاصيل نتائج التحليل</h3>

              {aiDetails.map((item, index) => (
                <div
                  key={item.id || index}
                  className="border rounded-xl p-4"
                >
                  <p className="font-bold">
                    {item.title || "مورد تعليمي"}
                  </p>

                  {item.error ? (
                    <p className="text-red-700 text-sm mt-2">
                      {item.error}
                    </p>
                  ) : (
                    <>
                      <p className="text-sm text-gray-600 mt-2">
                        التقييم التعليمي: {item.score}/100
                      </p>
                      <p className="text-sm text-gray-600 mt-1">
                        القرار: {item.decision}
                      </p>
                      <p className="text-sm text-gray-600 mt-1">
                        السبب: {item.reason}
                      </p>
                      {!item.rightsVerified && (
                        <p className="text-orange-700 text-sm mt-2">
                          حقوق الاستخدام غير مثبتة؛ المورد يحتاج مراجعة يدوية.
                        </p>
                      )}
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white rounded-2xl p-5 mb-6 shadow-sm">
          <h2 className="text-xl font-bold mb-2">
            اختبار الذكاء الاصطناعي Gemini
          </h2>

          <p className="text-gray-500 text-sm mb-4">
            التحقق من اتصال الخادم بخدمة Gemini.
          </p>

          <button
            onClick={testGemini}
            disabled={geminiTesting}
            className="bg-blue-700 hover:bg-blue-800 text-white px-6 py-3 rounded-xl font-bold disabled:opacity-50"
          >
            {geminiTesting
              ? "جار اختبار الاتصال..."
              : "اختبار اتصال Gemini"}
          </button>

          {geminiMessage && (
            <div
              className={`mt-4 p-4 rounded-xl font-semibold ${
                geminiSuccess
                  ? "bg-green-100 text-green-800"
                  : "bg-red-100 text-red-800"
              }`}
            >
              {geminiMessage}
            </div>
          )}
        </section>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <p className="text-sm text-gray-500">إجمالي الموارد</p>
            <strong className="text-3xl">{resources.length}</strong>
          </div>

          <div className="bg-white rounded-xl p-4 shadow-sm">
            <p className="text-sm text-gray-500">قيد المراجعة</p>
            <strong className="text-3xl text-orange-600">
              {pending.length}
            </strong>
          </div>

          <div className="bg-white rounded-xl p-4 shadow-sm">
            <p className="text-sm text-gray-500">مقبولة</p>
            <strong className="text-3xl text-green-700">
              {approved.length}
            </strong>
          </div>

          <div className="bg-white rounded-xl p-4 shadow-sm">
            <p className="text-sm text-gray-500">مرفوضة</p>
            <strong className="text-3xl text-red-600">
              {rejected.length}
            </strong>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <h2 className="text-2xl font-bold">
            مراجعة الموارد المكتشفة
          </h2>

          <button
            onClick={loadData}
            disabled={loading || running || aiReviewing}
            className="bg-[#173d32] text-white px-5 py-3 rounded-xl disabled:opacity-50"
          >
            {loading ? "جار التحميل..." : "تحديث البيانات ↻"}
          </button>
        </div>

        {error && (
          <div className="bg-red-100 text-red-800 p-3 rounded-xl mb-4">
            {error}
          </div>
        )}

        {message && (
          <div className="bg-green-100 text-green-800 p-3 rounded-xl mb-4">
            {message}
          </div>
        )}
      </div>
    </main>
  );
}
