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

export default function ScoutPage() {
  const [resources, setResources] = useState<Resource[]>([]);
  const [sources, setSources] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();

      if (sessionError || !sessionData.session) {
        throw new Error("انتهت جلسة الدخول. يرجى تسجيل الدخول مجدداً.");
      }

      const token = sessionData.session.access_token;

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
      } catch {
        throw new Error("استجابة الموارد من الخادم غير صالحة.");
      }

      try {
        sourceResult = JSON.parse(sourceText);
      } catch {
        throw new Error("استجابة المصادر من الخادم غير صالحة.");
      }

      if (!responses[0].ok || !resourceResult.success) {
        throw new Error(
          resourceResult.message || "تعذر تحميل الموارد."
        );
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

  async function reviewResource(
    id: string,
    status: "approved" | "rejected"
  ) {
    setSavingId(id);
    setMessage("");
    setError("");

    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;

      if (!token) {
        throw new Error("يرجى تسجيل الدخول مجدداً.");
      }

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

      const text = await response.text();
      let result: any;

      try {
        result = JSON.parse(text);
      } catch {
        throw new Error("استجابة الخادم غير صالحة.");
      }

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
    <main dir="rtl" className="min-h-screen bg-[#f5f6ef] p-4 md:p-8 text-[#173d32]">
      <div className="max-w-5xl mx-auto">

        <header className="bg-[#173d32] text-white rounded-2xl p-6 mb-6">
          <h1 className="text-3xl font-bold">EduDz Scout</h1>
          <p className="mt-2 text-white/80">
            محرك اكتشاف ومراجعة الموارد التعليمية الجزائرية
          </p>
        </header>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <p className="text-sm text-gray-500">إجمالي الموارد</p>
            <strong className="text-3xl">{resources.length}</strong>
          </div>

          <div className="bg-white rounded-xl p-4 shadow-sm">
            <p className="text-sm text-gray-500">قيد المراجعة</p>
            <strong className="text-3xl text-orange-600">{pending.length}</strong>
          </div>

          <div className="bg-white rounded-xl p-4 shadow-sm">
            <p className="text-sm text-gray-500">مقبولة</p>
            <strong className="text-3xl text-green-700">{approved.length}</strong>
          </div>

          <div className="bg-white rounded-xl p-4 shadow-sm">
            <p className="text-sm text-gray-500">مرفوضة</p>
            <strong className="text-3xl text-red-600">{rejected.length}</strong>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <h2 className="text-2xl font-bold">مراجعة الموارد المكتشفة</h2>

          <button
            onClick={loadData}
            disabled={loading}
            className="bg-[#173d32] text-white px-5 py-3 rounded-xl disabled:opacity-50"
          >
            {loading ? "جار التحميل..." : "تحديث البيانات ↻"}
          </button>
        </div>

        {message && (
          <div className="bg-green-100 text-green-800 p-4 rounded-xl mb-4">
            {message}
          </div>
        )}

        {error && (
          <div className="bg-red-100 text-red-800 p-4 rounded-xl mb-4">
            {error}
          </div>
        )}

        {loading && (
          <p className="text-center p-8">جار تحميل الموارد...</p>
        )}

        {!loading && resources.length === 0 && !error && (
          <div className="bg-white rounded-xl p-8 text-center">
            لا توجد موارد مكتشفة حالياً.
          </div>
        )}

        <div className="space-y-5">
          {resources.map((item) => (
            <article
              key={item.id}
              className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5"
            >
              <h3 className="text-xl font-bold mb-3">
                {item.title}
              </h3>

              <p className="text-gray-600 leading-8 mb-4 whitespace-pre-wrap">
                {item.description || "لا يوجد وصف لهذا المورد."}
              </p>

              <div className="flex flex-wrap gap-2 text-sm mb-4">
                {item.stage && <span className="bg-gray-100 px-3 py-2 rounded-lg">{item.stage}</span>}
                {item.level && <span className="bg-gray-100 px-3 py-2 rounded-lg">{item.level}</span>}
                {item.subject && <span className="bg-gray-100 px-3 py-2 rounded-lg">{item.subject}</span>}
                {item.platform && <span className="bg-gray-100 px-3 py-2 rounded-lg">{item.platform}</span>}
              </div>

              <div className="flex flex-wrap gap-3 mb-4">
                <span className="bg-blue-50 text-blue-800 px-3 py-2 rounded-lg text-sm">
                  حالة المراجعة: {item.review_status}
                </span>

                <span className="bg-orange-50 text-orange-800 px-3 py-2 rounded-lg text-sm">
                  حقوق الاستخدام: {item.rights_status || "pending"}
                </span>
              </div>

              {item.source_url && (
                <a
                  href={item.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block text-blue-700 underline mb-5"
                >
                  معاينة المصدر الأصلي ↗
                </a>
              )}

              <div className="flex flex-wrap gap-3 border-t pt-4">
                {item.review_status === "pending" ? (
                  <>
                    <button
                      onClick={() => reviewResource(item.id, "approved")}
                      disabled={savingId === item.id}
                      className="bg-green-700 text-white px-6 py-3 rounded-xl font-bold disabled:opacity-50"
                    >
                      {savingId === item.id ? "جار الحفظ..." : "✓ قبول المورد"}
                    </button>

                    <button
                      onClick={() => reviewResource(item.id, "rejected")}
                      disabled={savingId === item.id}
                      className="bg-red-600 text-white px-6 py-3 rounded-xl font-bold disabled:opacity-50"
                    >
                      ✕ رفض المورد
                    </button>
                  </>
                ) : (
                  <span className="text-gray-500 font-semibold">
                    {item.review_status === "approved"
                      ? "تم قبول هذا المورد"
                      : "تم رفض هذا المورد"}
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>

        <section className="bg-white rounded-2xl p-5 mt-8">
          <h2 className="text-xl font-bold mb-3">مصادر البحث</h2>
          <p className="text-gray-600">
            عدد المصادر المسجلة: {sources.length}
          </p>
        </section>

        <footer className="text-center text-gray-500 text-sm py-8">
          EduDz — رفيق الأستاذ من التحضير إلى التقييم
        </footer>
      </div>
    </main>
  );
  }
