"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Resource = {
  id: string;
  title: string;
  source_url: string;
  description: string | null;
  stage: string | null;
  level: string | null;
  subject: string | null;
  resource_type: string | null;
  review_status: string;
  rights_status: string;
  discovered_at: string;
};

export default function ScoutPage() {
  const [resources, setResources] = useState<Resource[]>([]);
  const [sources, setSources] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [stats, setStats] = useState<any>(null);

  async function loadData() {
    const { data: sourceData } = await supabase
      .from("discovery_sources")
      .select("*")
      .order("created_at", { ascending: false });

    const { data: resourceData, error } = await supabase
      .from("discovered_resources")
      .select("*")
      .order("discovered_at", { ascending: false });

    setSources(sourceData || []);

    if (error) {
      setMessage("تعذر تحميل الموارد: " + error.message);
      return;
    }

    setResources(resourceData || []);
  }

  useEffect(() => {
    loadData();
  }, []);

  async function runScout() {
    setLoading(true);
    setMessage("جاري تشغيل محرك EduDz Scout...");

    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;

      if (!token) {
        throw new Error("يرجى تسجيل الدخول مجدداً");
      }

      const response = await fetch("/api/scout/run", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "فشل تشغيل المحرك");
      }

      setStats(result);
      setMessage("اكتملت عملية البحث بنجاح.");
      await loadData();

    } catch (error: any) {
      setMessage(error.message || "حدث خطأ أثناء البحث");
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

    try {
      const { error } = await supabase
        .from("discovered_resources")
        .update({ review_status: status })
        .eq("id", id);

      if (error) {
        throw error;
      }

      setMessage(
        status === "approved"
          ? "تم قبول المورد بنجاح."
          : "تم رفض المورد."
      );

      await loadData();

    } catch (error: any) {
      setMessage(
        "تعذر تحديث حالة المورد: " + error.message
      );
    } finally {
      setSavingId(null);
    }
  }

  const pendingResources = resources.filter(
    (item) => item.review_status === "pending"
  );

  return (
    <main dir="rtl" className="min-h-screen bg-slate-100 p-5">
      <div className="mx-auto max-w-6xl">

        <header className="mb-8 rounded-2xl bg-gradient-to-l from-blue-950 to-blue-700 p-7 text-white shadow-lg">
          <h1 className="text-3xl font-black">
            EduDz Scout
          </h1>
          <p className="mt-2 text-blue-100">
            محرك اكتشاف ومراجعة الموارد التعليمية الجزائرية
          </p>
        </header>

        <section className="mb-7 rounded-2xl bg-white p-6 shadow">
          <h2 className="mb-3 text-xl font-bold text-slate-800">
            مركز البحث
          </h2>

          <p className="mb-5 text-slate-500">
            تشغيل عمليات البحث عن الموارد التعليمية.
          </p>

          <button
            onClick={runScout}
            disabled={loading}
            className="rounded-xl bg-blue-700 px-8 py-4 font-bold text-white disabled:opacity-50"
          >
            {loading
              ? "جاري البحث..."
              : "تشغيل البحث الشامل الآن"}
          </button>

          {message && (
            <div className="mt-5 rounded-xl bg-blue-50 p-4 font-semibold text-blue-900">
              {message}
            </div>
          )}
        </section>

        {stats && (
          <section className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-white p-5 shadow">
              <p className="text-slate-500">عمليات البحث</p>
              <strong className="text-3xl text-blue-800">
                {stats.queries_count ?? 0}
              </strong>
            </div>

            <div className="rounded-xl bg-white p-5 shadow">
              <p className="text-slate-500">الموارد المكتشفة</p>
              <strong className="text-3xl text-green-700">
                {stats.resources_discovered ?? 0}
              </strong>
            </div>

            <div className="rounded-xl bg-white p-5 shadow">
              <p className="text-slate-500">العمليات المتعثرة</p>
              <strong className="text-3xl text-red-600">
                {stats.failed_operations ?? 0}
              </strong>
            </div>
          </section>
        )}

        <section className="mb-7 rounded-2xl bg-white p-6 shadow">
          <div className="mb-5 flex flex-wrap justify-between gap-3">
            <h2 className="text-xl font-bold">
              مراجعة الموارد المكتشفة
            </h2>

            <span className="rounded-lg bg-amber-100 px-4 py-2 font-bold text-amber-800">
              في انتظار المراجعة: {pendingResources.length}
            </span>
          </div>

          {resources.length === 0 ? (
            <p className="text-slate-500">
              لا توجد موارد محفوظة حالياً.
            </p>
          ) : (
            resources.map((item) => (
              <article
                key={item.id}
                className="mb-4 rounded-xl border border-slate-200 p-5"
              >
                <h3 className="text-lg font-bold text-blue-900">
                  {item.title}
                </h3>

                <p className="mt-3 leading-8 text-slate-600">
                  {item.description || "لا يوجد وصف."}
                </p>

                <div className="my-3 flex flex-wrap gap-2 text-sm">
                  {item.stage && (
                    <span className="rounded bg-blue-50 px-3 py-1">
                      الطور: {item.stage}
                    </span>
                  )}

                  {item.level && (
                    <span className="rounded bg-blue-50 px-3 py-1">
                      المستوى: {item.level}
                    </span>
                  )}

                  {item.subject && (
                    <span className="rounded bg-blue-50 px-3 py-1">
                      المادة: {item.subject}
                    </span>
                  )}
                </div>

                <a
                  href={item.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block font-bold text-blue-700 underline"
                >
                  معاينة المصدر الأصلي ←
                </a>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <span className="rounded-lg bg-slate-100 px-3 py-2 text-sm">
                    حالة المراجعة: {item.review_status}
                  </span>

                  <span className="rounded-lg bg-slate-100 px-3 py-2 text-sm">
                    حقوق الاستخدام: {item.rights_status}
                  </span>
                </div>

                {item.review_status === "pending" && (
                  <div className="mt-4 flex flex-wrap gap-3">
                    <button
                      onClick={() =>
                        reviewResource(item.id, "approved")
                      }
                      disabled={savingId === item.id}
                      className="rounded-lg bg-green-700 px-5 py-3 font-bold text-white disabled:opacity-50"
                    >
                      قبول المورد
                    </button>

                    <button
                      onClick={() =>
                        reviewResource(item.id, "rejected")
                      }
                      disabled={savingId === item.id}
                      className="rounded-lg bg-red-600 px-5 py-3 font-bold text-white disabled:opacity-50"
                    >
                      رفض المورد
                    </button>
                  </div>
                )}
              </article>
            ))
          )}
        </section>

        <section className="rounded-2xl bg-white p-6 shadow">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">
              مصادر البحث المسجلة
            </h2>

            <a
              href="/admin/scout/runs"
              className="rounded-lg bg-slate-100 px-4 py-2 text-blue-800"
            >
              سجل العمليات
            </a>
          </div>

          {sources.length === 0 ? (
            <p className="text-slate-500">
              لا توجد مصادر مسجلة.
            </p>
          ) : (
            sources.map((source) => (
              <div
                key={source.id}
                className="mb-3 rounded-xl border border-slate-200 p-4"
              >
                <h3 className="font-bold">
                  {source.name}
                </h3>

                <p className="mt-1 break-all text-sm text-slate-500">
                  {source.url}
                </p>
              </div>
            ))
          )}
        </section>

      </div>
    </main>
  );
}
