"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function ScoutPage() {
  const [sources, setSources] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [stats, setStats] = useState<any>(null);

  async function loadSources() {
    const { data } = await supabase
      .from("discovery_sources")
      .select("*")
      .order("created_at", { ascending: false });

    setSources(data || []);
  }

  useEffect(() => {
    loadSources();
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
    } catch (error: any) {
      setMessage(error.message || "حدث خطأ أثناء البحث");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main dir="rtl" className="min-h-screen bg-slate-100 p-5">
      <div className="mx-auto max-w-6xl">

        <header className="mb-8 rounded-2xl bg-gradient-to-l from-blue-950 to-blue-700 p-7 text-white shadow-lg">
          <h1 className="text-3xl font-black">
            EduDz Scout
          </h1>
          <p className="mt-2 text-blue-100">
            محرك اكتشاف وجمع الموارد التعليمية الجزائرية
          </p>
        </header>

        <section className="mb-7 rounded-2xl bg-white p-6 shadow">
          <h2 className="mb-3 text-xl font-bold text-slate-800">
            مركز البحث الذكي
          </h2>

          <p className="mb-5 text-slate-500">
            تشغيل عمليات البحث عن الدروس والمذكرات والاختبارات
            والموارد التربوية من المصادر المتاحة.
          </p>

          <button
            onClick={runScout}
            disabled={loading}
            className="rounded-xl bg-blue-700 px-8 py-4 font-bold text-white shadow transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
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
                <h3 className="font-bold text-slate-800">
                  {source.name}
                </h3>

                <p className="mt-1 break-all text-sm text-slate-500">
                  {source.url}
                </p>

                <span className={
                  source.is_enabled
                    ? "text-sm font-bold text-green-700"
                    : "text-sm text-red-600"
                }>
                  {source.is_enabled ? "● مفعّل" : "● معطّل"}
                </span>
              </div>
            ))
          )}
        </section>

      </div>
    </main>
  );
      }
