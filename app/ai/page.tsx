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

const tasks = [
  "بحث موارد",
  "تحضير درس",
  "اختبارات",
  "تمارين",
  "حلول",
  "سلم تنقيط",
  "مذكرات",
  "تعديل وثيقة",
];

const suggestions = [
  "تمارين في الإعراب للسنة الرابعة متوسط",
  "اختبار اللغة الإنجليزية للسنة الخامسة ابتدائي",
  "مقالة فلسفية حول الحرية",
  "مذكرة التركيب الضوئي",
];

export default function AIPage() {
  const [query, setQuery] = useState("");
  const [stage, setStage] = useState("الثانوي");
  const [level, setLevel] = useState("");
  const [subject, setSubject] = useState("");
  const [task, setTask] = useState("بحث موارد");
  const [format, setFormat] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);

  async function searchResources(e?: React.FormEvent) {
    e?.preventDefault();

    if (query.trim().length < 3) {
      setMessage("يرجى كتابة موضوع واضح لا يقل عن 3 أحرف.");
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
          format,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "تعذر إتمام البحث.");
      }

      setResults(data.results || []);

      setMessage(
        data.total
          ? `عدد النتائج: ${data.total}.`
          : "لم نجد ملفاً مطابقاً. جرّب كلمات أقل، أو اختر «كل الصيغ»."
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "حدث خطأ أثناء الاتصال بالخدمة."
      );
    } finally {
      setLoading(false);
    }
  }

  async function copyResult(item: SearchResult) {
    const text = `${item.title}\n\n${item.content}\n\nالمصدر: ${item.url}`;

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setMessage("تعذر النسخ. يرجى نسخ النص يدوياً.");
    }
  }

  function resetSearch() {
    setQuery("");
    setResults([]);
    setMessage("");
    setCopied(false);
  }

  return (
    <main dir="rtl" className="min-h-screen bg-slate-50 text-slate-800">

      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">

          <Link href="/" className="text-2xl font-black text-emerald-950">
            Edu<span className="text-amber-600">Dz</span>
          </Link>

          <Link
            href="/dashboard"
            className="rounded-xl bg-emerald-50 px-4 py-2 text-sm font-bold text-emerald-900 hover:bg-emerald-100"
          >
            فضاء الأستاذ
          </Link>

        </div>
      </header>

      <section className="relative overflow-hidden bg-gradient-to-bl from-emerald-950 via-emerald-900 to-teal-700 px-5 py-16 text-white">

        <div className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full bg-white/5" />

        <div className="relative mx-auto max-w-4xl text-center">

          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl border border-white/20 bg-white/10 text-5xl shadow-lg">
            🤖
          </div>

          <span className="rounded-full border border-emerald-300/30 bg-white/10 px-4 py-2 text-xs font-bold text-emerald-100">
            EduDz Intelligence
          </span>

          <h1 className="mt-6 text-3xl font-black leading-relaxed md:text-5xl">
            مساعدك التربوي الذكي
          </h1>

          <p className="mx-auto mt-5 max-w-2xl leading-8 text-emerald-100">
            ابحث عن المراجع والموارد التعليمية، واكتشف الدروس والمذكرات
            والاختبارات المناسبة لمنهاجك الدراسي.
          </p>

        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-10">

        <div className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-4">

          {[
            ["📚", "بحث الموارد"],
            ["📝", "تحضير الدروس"],
            ["📊", "الاختبارات"],
            ["🧮", "حلول التمارين"],
          ].map(([icon, title]) => (
            <div
              key={title}
              className="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm"
            >
              <div className="mb-2 text-3xl">{icon}</div>
              <p className="font-bold text-emerald-950">{title}</p>
            </div>
          ))}

        </div>

        <form
          onSubmit={searchResources}
          className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm md:p-8"
        >

          <div className="mb-7">
            <h2 className="text-2xl font-black text-emerald-950">
              ماذا تريد من مساعدك الذكي؟
            </h2>

            <p className="mt-2 text-sm leading-7 text-slate-500">
              حدد الخدمة والمستوى الدراسي، ثم اكتب طلبك بالتفصيل.
            </p>
          </div>

          <label className="mb-3 block font-bold">
            موضوع البحث أو الطلب
          </label>

          <textarea
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="مثال: ابحث عن تمارين الدوال العددية للسنة الثانية ثانوي..."
            rows={4}
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-4 leading-8 outline-none transition focus:border-emerald-700 focus:bg-white focus:ring-2 focus:ring-emerald-100"
          />

          <div className="mt-3">
            <p className="mb-3 text-sm font-bold text-slate-500">
              اقتراحات جاهزة:
            </p>

            <div className="flex flex-wrap gap-2">
              {suggestions.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setQuery(item)}
                  className="rounded-full border border-emerald-100 bg-emerald-50 px-3 py-2 text-xs text-emerald-900 transition hover:bg-emerald-100"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-7 grid gap-5 sm:grid-cols-2">

            <div>
              <label className="mb-2 block font-bold">
                نوع الخدمة
              </label>

              <select
                value={task}
                onChange={(e) => setTask(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white p-4 outline-none focus:border-emerald-700"
              >
                {tasks.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block font-bold">
                الطور التعليمي
              </label>

              <select
                value={stage}
                onChange={(e) => setStage(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white p-4 outline-none focus:border-emerald-700"
              >
                <option>التحضيري</option>
                <option>الابتدائي</option>
                <option>المتوسط</option>
                <option>الثانوي</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block font-bold">
                المستوى الدراسي
              </label>

              <input
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                placeholder="مثال: السنة الثانية علوم تجريبية"
                className="w-full rounded-xl border border-slate-200 p-4 outline-none focus:border-emerald-700"
              />
            </div>

            <div>
              <label className="mb-2 block font-bold">
                المادة التعليمية
              </label>

              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="مثال: اللغة العربية"
                className="w-full rounded-xl border border-slate-200 p-4 outline-none focus:border-emerald-700"
              />
            </div>

          </div>

          <div className="mt-5">
            <label className="mb-2 block font-bold">
              صيغة الملف
            </label>

            <select
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white p-4 outline-none focus:border-emerald-700"
            >
              <option value="">كل الصيغ</option>
              <option value="pdf">PDF</option>
              <option value="word">Word</option>
              <option value="latex">LaTeX</option>
            </select>
          </div>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">

            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-xl bg-emerald-900 px-5 py-4 font-black text-white shadow-sm transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "⏳ جارٍ البحث..." : "🔍 ابدأ البحث الذكي"}
            </button>

            <button
              type="button"
              onClick={resetSearch}
              className="rounded-xl border border-slate-200 px-6 py-4 font-bold text-slate-600 transition hover:bg-slate-100"
            >
              مسح الطلب
            </button>

          </div>

          {message && (
            <div className="mt-5 rounded-xl border border-emerald-100 bg-emerald-50 p-4 text-sm leading-7 text-emerald-950">
              {message}
            </div>
          )}

        </form>

        <section className="mt-12">

          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">

            <div>
              <h2 className="text-2xl font-black text-emerald-950">
                نتائج البحث
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                المصادر والروابط المكتشفة أثناء البحث.
              </p>
            </div>

            <span className="rounded-full bg-emerald-100 px-4 py-2 text-sm font-bold text-emerald-900">
              {results.length} نتيجة
            </span>

          </div>

          {loading && (
            <div className="rounded-2xl border bg-white p-10 text-center">
              <div className="mb-4 text-4xl">🔎</div>
              <p className="font-bold text-emerald-950">
                يجري البحث عن الموارد المناسبة...
              </p>
              <p className="mt-2 text-sm text-slate-500">
                يرجى الانتظار قليلاً.
              </p>
            </div>
          )}

          {!loading && results.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <div className="mb-4 text-4xl">📖</div>
              <p className="font-bold text-slate-700">
                لم تبدأ عملية البحث بعد.
              </p>
              <p className="mt-2 text-sm text-slate-500">
                اكتب موضوعك وستظهر النتائج هنا.
              </p>
            </div>
          )}

          <div className="space-y-5">

            {results.map((item, index) => (
              <article
                key={`${item.url}-${index}`}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md md:p-6"
              >

                <div className="mb-4 flex items-center justify-between gap-3">
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
                    نتيجة {index + 1}
                  </span>

                  {typeof item.score === "number" && (
                    <span className="text-xs text-slate-400">
                      درجة الصلة: {Math.round(item.score * 100)}%
                    </span>
                  )}
                </div>

                <h3 className="mb-3 text-lg font-black leading-8 text-emerald-950">
                  {item.title}
                </h3>

                <p className="mb-5 whitespace-pre-line leading-8 text-slate-600">
                  {item.content}
                </p>

                <div className="flex flex-wrap gap-3">

                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-xl bg-emerald-800 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-700"
                  >
                    {/\.(pdf|docx?|tex)($|[?#])|(drive|docs)\.google\.com/i.test(item.url)
                    ? "تحميل الملف"
                    : item.url.startsWith("https://t.me/")
                      ? "فتح منشور الملف"
                      : "فتح الصفحة"}
                  </a>

                  <button
                    type="button"
                    onClick={() => copyResult(item)}
                    className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
                  >
                    {copied ? "تم النسخ ✓" : "نسخ النتيجة"}
                  </button>

                </div>

              </article>
            ))}

          </div>

        </section>

      </section>

      <footer className="mt-12 bg-emerald-950 px-5 py-9 text-center text-sm text-emerald-100">
        <p className="text-lg font-black">
          Edu<span className="text-amber-400">Dz</span>
        </p>
        <p className="mt-2">
          رفيق الأستاذ من التحضير إلى التقييم
        </p>
        <p className="mt-3 text-xs text-emerald-300">
          © جميع الحقوق محفوظة
        </p>
      </footer>

    </main>
  );
  }
