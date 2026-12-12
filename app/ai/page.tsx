"use client";

import { useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

type SearchResult = {
  title: string;
  url: string;
  content: string;
  score: number;
};

export default function AIPage() {
  const [query, setQuery] = useState("");
  const [stage, setStage] = useState("الثانوي");
  const [level, setLevel] = useState("");
  const [subject, setSubject] = useState("الرياضيات");
  const [task, setTask] = useState("بحث موارد");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function searchResources(e: React.FormEvent) {
    e.preventDefault();

    if (query.trim().length < 3) {
      setMessage("اكتب موضوع البحث بشكل أوضح.");
      return;
    }

    setLoading(true);
    setMessage("");
    setResults([]);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        window.location.href = "/login";
        return;
      }

      const response = await fetch("/api/scout/search", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          query: query.trim(),
          stage,
          level,
          subject,
          task,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "تعذر إتمام البحث.");
      }

      setResults(data.results || []);

      setMessage(
        `اكتمل البحث: ${data.total || 0} نتيجة، وحُفظ ${data.saved || 0} رابط جديد تلقائياً.`
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "حدث خطأ أثناء البحث."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main dir="rtl" className="min-h-screen bg-slate-50">

      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5">
          <Link href="/" className="text-2xl font-black text-emerald-900">
            Edu<span className="text-amber-600">Dz</span>
          </Link>

          <Link
            href="/dashboard"
            className="rounded-xl bg-emerald-50 px-4 py-2 font-bold text-emerald-800"
          >
            فضاء الأستاذ
          </Link>
        </div>
      </header>

      <section className="bg-gradient-to-bl from-emerald-950 to-emerald-700 px-5 py-14 text-white">
        <div className="mx-auto max-w-4xl text-center">
          <div className="mb-5 text-5xl">🤖</div>

          <h1 className="mb-5 text-3xl font-black md:text-4xl">
            المساعد التربوي الذكي
          </h1>

          <p className="leading-8 text-emerald-100">
            ابحث عن الدروس والمذكرات والاختبارات والتمارين
            والموارد التعليمية من مصادر متعددة.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-5 py-12">

        <form
          onSubmit={searchResources}
          className="rounded-3xl border bg-white p-6 shadow-sm md:p-9"
        >
          <h2 className="mb-6 text-2xl font-black text-emerald-950">
            ماذا تريد أن تبحث عنه؟
          </h2>

          <textarea
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="مثال: تمارين الدوال العددية للسنة الثانية ثانوي..."
            rows={4}
            className="mb-6 w-full rounded-2xl border border-slate-200 p-4 leading-8 outline-none focus:border-emerald-700"
          />

          <div className="grid gap-5 sm:grid-cols-2">

            <div>
              <label className="mb-2 block font-bold">
                نوع الخدمة
              </label>

              <select
                value={task}
                onChange={(e) => setTask(e.target.value)}
                className="w-full rounded-xl border p-4"
              >
                <option>بحث موارد</option>
                <option>تحضير درس</option>
                <option>اختبارات</option>
                <option>تمارين</option>
                <option>حلول</option>
                <option>سلم تنقيط</option>
                <option>مذكرات</option>
                <option>تعديل وثيقة</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block font-bold">
                الطور التعليمي
              </label>

              <select
                value={stage}
                onChange={(e) => setStage(e.target.value)}
                className="w-full rounded-xl border p-4"
              >
                <option>التحضيري</option>
                <option>الابتدائي</option>
                <option>المتوسط</option>
                <option>الثانوي</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block font-bold">
                المستوى
              </label>

              <input
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                placeholder="مثال: السنة الثانية"
                className="w-full rounded-xl border p-4"
              />
            </div>

            <div>
              <label className="mb-2 block font-bold">
                المادة
              </label>

              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="المادة التعليمية"
                className="w-full rounded-xl border p-4"
              />
            </div>

          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-7 w-full rounded-xl bg-emerald-900 py-4 font-black text-white transition hover:bg-emerald-800 disabled:opacity-50"
          >
            {loading ? "جارٍ البحث..." : "🔍 ابدأ البحث الذكي"}
          </button>

          {message && (
            <div className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm leading-7 text-emerald-900">
              {message}
            </div>
          )}

        </form>

        <section className="mt-12">

          <h2 className="mb-6 text-2xl font-black text-emerald-950">
            نتائج البحث
          </h2>

          {results.length === 0 && !loading && (
            <div className="rounded-2xl border border-dashed bg-white p-10 text-center text-slate-500">
              ستظهر نتائج البحث هنا.
            </div>
          )}

          <div className="space-y-5">

            {results.map((item, index) => (
              <article
                key={`${item.url}-${index}`}
                className="rounded-2xl border bg-white p-6 shadow-sm"
              >
                <h3 className="mb-3 text-lg font-black text-emerald-950">
                  {item.title}
                </h3>

                <p className="mb-5 whitespace-pre-line leading-8 text-slate-600">
                  {item.content}
                </p>

                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block rounded-xl bg-emerald-800 px-5 py-3 font-bold text-white hover:bg-emerald-700"
                >
                  زيارة المصدر الأصلي ←
                </a>
              </article>
            ))}

          </div>
        </section>

      </section>

      <footer className="mt-12 bg-emerald-950 px-5 py-8 text-center text-sm text-emerald-100">
        EduDz © رفيق الأستاذ من التحضير إلى التقييم
      </footer>

    </main>
  );
}
