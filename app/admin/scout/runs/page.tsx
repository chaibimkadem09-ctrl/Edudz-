"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Run = {
  id: string;
  source_id: string | null;
  status: string;
  resources_found: number;
  error_message: string | null;
  started_at: string;
  finished_at: string | null;
};

export default function ScoutRunsPage() {
  const [runs, setRuns] = useState<Run[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  async function loadRuns() {
    try {
      setLoading(true);
      setMessage("");

      const { data, error } = await supabase.auth.getSession();

      if (error || !data.session) {
        throw new Error("يرجى تسجيل الدخول أولاً");
      }

      const response = await fetch("/api/scout/runs", {
        headers: {
          Authorization: `Bearer ${data.session.access_token}`,
        },
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "تعذر تحميل سجل البحث");
      }

      setRuns(result.runs || []);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "حدث خطأ"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRuns();
  }, []);

  function statusLabel(status: string) {
    switch (status) {
      case "completed":
        return "مكتملة";
      case "running":
        return "قيد التنفيذ";
      case "failed":
        return "فشلت";
      case "pending":
        return "في الانتظار";
      default:
        return status;
    }
  }

  function statusColor(status: string) {
    switch (status) {
      case "completed":
        return "text-emerald-400";
      case "failed":
        return "text-red-400";
      case "running":
        return "text-cyan-400";
      default:
        return "text-amber-400";
    }
  }

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-slate-950 px-4 py-8 text-white"
    >
      <div className="mx-auto max-w-5xl">

        <Link
          href="/admin/scout"
          className="mb-6 inline-block text-sm text-cyan-400 hover:underline"
        >
          ← العودة إلى مصادر البحث
        </Link>

        <header className="mb-8 rounded-2xl border border-cyan-900 bg-slate-900 p-6">
          <div className="mb-2 text-3xl">📊</div>

          <h1 className="text-2xl font-bold text-cyan-300">
            سجل عمليات EduDz Scout
          </h1>

          <p className="mt-2 text-slate-300">
            متابعة عمليات الاكتشاف ونتائجها.
          </p>
        </header>

        {message && (
          <div className="mb-5 rounded-xl border border-red-800 bg-red-950 p-4 text-sm text-red-200">
            {message}
          </div>
        )}

        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6">

          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">
              العمليات المسجلة
            </h2>

            <button
              onClick={loadRuns}
              disabled={loading}
              className="rounded-xl bg-cyan-700 px-5 py-2 text-sm font-bold hover:bg-cyan-600 disabled:opacity-50"
            >
              تحديث السجل ↻
            </button>
          </div>

          {loading ? (
            <p className="py-10 text-center text-slate-400">
              جارٍ تحميل السجل...
            </p>
          ) : runs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-700 p-8 text-center">
              <div className="mb-3 text-4xl">🔍</div>

              <p className="font-bold">
                لا توجد عمليات بحث مسجلة
              </p>

              <p className="mt-2 text-sm text-slate-400">
                ستظهر هنا نتائج عمليات الاكتشاف بعد تشغيلها.
              </p>
            </div>
          ) : (
            <div className="space-y-4">

              {runs.map((run) => (
                <article
                  key={run.id}
                  className="rounded-xl border border-slate-700 bg-slate-800 p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">

                    <div>
                      <p className="text-xs text-slate-400">
                        رقم العملية
                      </p>

                      <p className="mt-1 break-all text-sm">
                        {run.id}
                      </p>
                    </div>

                    <span className={`font-bold ${statusColor(run.status)}`}>
                      {statusLabel(run.status)}
                    </span>

                  </div>

                  <div className="mt-5 grid gap-4 sm:grid-cols-2">

                    <div className="rounded-lg bg-slate-900 p-3">
                      <p className="text-xs text-slate-400">
                        الموارد المكتشفة
                      </p>

                      <p className="mt-1 text-xl font-bold text-cyan-300">
                        {run.resources_found ?? 0}
                      </p>
                    </div>

                    <div className="rounded-lg bg-slate-900 p-3">
                      <p className="text-xs text-slate-400">
                        تاريخ بدء العملية
                      </p>

                      <p className="mt-1 text-sm">
                        {new Date(run.started_at).toLocaleString("ar-DZ")}
                      </p>
                    </div>

                  </div>

                  {run.error_message && (
                    <p className="mt-4 rounded-lg bg-red-950 p-3 text-sm text-red-300">
                      {run.error_message}
                    </p>
                  )}

                  {run.finished_at && (
                    <p className="mt-3 text-xs text-slate-400">
                      تاريخ الانتهاء:{" "}
                      {new Date(run.finished_at).toLocaleString("ar-DZ")}
                    </p>
                  )}
                </article>
              ))}

            </div>
          )}

        </section>

        <footer className="mt-8 text-center text-xs text-slate-500">
          EduDz Scout — رفيق الأستاذ من التحضير إلى التقييم
        </footer>

      </div>
    </main>
  );
        }
