"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

type Resource = {
  id: string;
  title: string;
  description: string | null;
  stage: string | null;
  level: string | null;
  subject: string | null;
  resource_type: string | null;
  source_name: string;
  source_url: string | null;
  file_url: string | null;
};

export default function ResourcesPage() {
  const [resources, setResources] = useState<Resource[]>([]);
  const [search, setSearch] = useState("");
  const [stage, setStage] = useState("");
  const [subject, setSubject] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadResources() {
      setLoading(true);
      setError("");

      const { data, error } = await supabase
        .from("resources")
        .select(
          "id,title,description,stage,level,subject,resource_type,source_name,source_url,file_url"
        )
        .eq("is_published", true)
        .order("created_at", { ascending: false });

      if (error) {
        setError("تعذر تحميل المكتبة. يرجى المحاولة لاحقاً.");
      } else {
        setResources(data || []);
      }

      setLoading(false);
    }

    loadResources();
  }, []);

  const filtered = resources.filter((item) => {
    const text = [
      item.title,
      item.description,
      item.level,
      item.subject,
      item.source_name,
    ]
      .join(" ")
      .toLowerCase();

    return (
      text.includes(search.toLowerCase()) &&
      (!stage || item.stage === stage) &&
      (!subject || item.subject === subject)
    );
  });

  const subjects = Array.from(
    new Set(resources.map((item) => item.subject).filter(Boolean))
  );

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

      <section className="bg-gradient-to-bl from-emerald-950 to-emerald-700 px-5 py-14 text-center text-white">
        <h1 className="mb-4 text-3xl font-black md:text-4xl">
          المكتبة التربوية EduDz
        </h1>

        <p className="text-emerald-100">
          موارد تعليمية منظمة لمساعدة الأستاذ في التحضير والتقييم.
        </p>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-10">

        <div className="mb-8 grid gap-4 rounded-2xl border bg-white p-5 md:grid-cols-3">

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث عن درس أو اختبار أو مذكرة..."
            className="rounded-xl border p-4 outline-none focus:border-emerald-700"
          />

          <select
            value={stage}
            onChange={(e) => setStage(e.target.value)}
            className="rounded-xl border p-4"
          >
            <option value="">جميع الأطوار</option>
            <option value="التحضيري">التحضيري</option>
            <option value="الابتدائي">الابتدائي</option>
            <option value="المتوسط">المتوسط</option>
            <option value="الثانوي">الثانوي</option>
          </select>

          <select
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="rounded-xl border p-4"
          >
            <option value="">جميع المواد</option>

            {subjects.map((item) => (
              <option key={item} value={item!}>
                {item}
              </option>
            ))}
          </select>

        </div>

        <div className="mb-7 flex items-center justify-between">
          <h2 className="text-xl font-black text-emerald-950">
            الموارد المتاحة
          </h2>

          <span className="rounded-full bg-emerald-100 px-4 py-2 text-sm font-bold text-emerald-800">
            {filtered.length} مورد
          </span>
        </div>

        {loading && (
          <p className="py-12 text-center text-emerald-800">
            جارٍ تحميل المكتبة...
          </p>
        )}

        {error && (
          <div className="rounded-xl bg-red-50 p-5 text-center text-red-700">
            {error}
          </div>
        )}

        {!loading && !error && filtered.length === 0 && (
          <div className="rounded-2xl border border-dashed bg-white p-12 text-center">
            <div className="mb-4 text-4xl">📚</div>

            <h3 className="mb-3 font-black text-emerald-950">
              لا توجد موارد منشورة حالياً
            </h3>

            <p className="text-sm text-slate-500">
              ستظهر هنا الموارد التي تتم الموافقة على نشرها.
            </p>

            <Link
              href="/ai"
              className="mt-6 inline-block rounded-xl bg-emerald-800 px-6 py-3 font-bold text-white"
            >
              ابحث عن موارد جديدة
            </Link>
          </div>
        )}

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">

          {filtered.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl border bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
            >
              <div className="mb-4 flex items-center justify-between">
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
                  {item.resource_type || "مورد تربوي"}
                </span>

                <span className="text-xs text-slate-400">
                  {item.stage || "مختلف الأطوار"}
                </span>
              </div>

              <h3 className="mb-3 text-lg font-black text-emerald-950">
                {item.title}
              </h3>

              <p className="mb-5 line-clamp-4 text-sm leading-7 text-slate-600">
                {item.description || "لا يوجد وصف إضافي لهذا المورد."}
              </p>

              <div className="mb-5 space-y-2 text-sm text-slate-500">
                {item.level && <p>المستوى: {item.level}</p>}
                {item.subject && <p>المادة: {item.subject}</p>}
                <p>المصدر: {item.source_name}</p>
              </div>

              {(item.file_url || item.source_url) && (
                <a
                  href={item.file_url || item.source_url || "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-xl bg-emerald-900 px-5 py-3 text-center font-bold text-white hover:bg-emerald-800"
                >
                  فتح المورد ←
                </a>
              )}
            </article>
          ))}

        </div>

      </section>

      <footer className="bg-emerald-950 px-5 py-8 text-center text-sm text-emerald-100">
        EduDz © رفيق الأستاذ من التحضير إلى التقييم
      </footer>

    </main>
  );
}
