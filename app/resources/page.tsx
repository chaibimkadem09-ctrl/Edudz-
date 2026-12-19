"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

type Resource = {
  id: string;
  title: string;
  source_name: string;
  description?: string | null;
  stage?: string | null;
  level?: string | null;
  subject?: string | null;
  resource_type?: string | null;
  source_url?: string | null;
  file_url?: string | null;
  created_at?: string;
};

function getResourceUrl(item: Resource): string | null {
  const rawUrl = item.file_url?.trim() || item.source_url?.trim();

  if (!rawUrl) return null;

  const preparedUrl = /^https?:\/\//i.test(rawUrl)
    ? rawUrl
    : `https://${rawUrl}`;

  try {
    const url = new URL(preparedUrl);

    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return null;
    }

    return url.href;
  } catch {
    return null;
  }
}

export default function ResourcesPage() {
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [stage, setStage] = useState("");
  const [level, setLevel] = useState("");
  const [subject, setSubject] = useState("");
  const [type, setType] = useState("");

  useEffect(() => {
    // استقبال كلمة البحث من رابط الصفحة
    const params = new URLSearchParams(window.location.search);
    const initialQuery = params.get("q");

    if (initialQuery) {
      setSearch(initialQuery);
    }

    async function loadResources() {
      setLoading(true);
      setError("");

      const { data, error } = await supabase
        .from("resources")
        .select("*")
        .eq("is_published", true)
        .order("created_at", { ascending: false });

      if (error) {
        setError("تعذر تحميل الموارد: " + error.message);
      } else {
        setResources((data || []) as Resource[]);
      }

      setLoading(false);
    }

    loadResources();
  }, []);

  const unique = (key: keyof Resource) =>
    Array.from(
      new Set(
        resources
          .map((item) => item[key])
          .filter(
            (value): value is string =>
              typeof value === "string" && value.trim() !== ""
          )
      )
    );

  const filteredResources = useMemo(() => {
    return resources.filter((item) => {
      const text = [
        item.title,
        item.description,
        item.subject,
        item.stage,
        item.level,
        item.resource_type,
        item.source_name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return (
        text.includes(search.toLowerCase()) &&
        (!stage || item.stage === stage) &&
        (!level || item.level === level) &&
        (!subject || item.subject === subject) &&
        (!type || item.resource_type === type)
      );
    });
  }, [resources, search, stage, level, subject, type]);

  function resetFilters() {
    setSearch("");
    setStage("");
    setLevel("");
    setSubject("");
    setType("");
  }

  return (
    <main dir="rtl" className="min-h-screen bg-slate-50 text-slate-800">
      <header className="bg-gradient-to-l from-emerald-950 to-teal-800 text-white">
        <div className="mx-auto max-w-7xl px-5 py-8">
          <Link href="/" className="text-sm text-emerald-100 hover:text-white">
            ← الصفحة الرئيسية
          </Link>

          <h1 className="mt-5 text-3xl font-bold md:text-4xl">
            المكتبة التربوية
          </h1>

          <p className="mt-3 text-emerald-100">
            كل ما يحتاجه الأستاذ من مذكرات ودروس واختبارات ومراجع.
          </p>

          <div className="mt-6 inline-flex rounded-full bg-white/15 px-4 py-2 text-sm">
            {resources.length} مورد منشور
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-5 py-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-xl font-bold">ابحث عن موردك</h2>

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث عن درس أو مذكرة أو اختبار..."
            className="w-full rounded-xl border border-slate-300 p-4 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
          />

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <select
              value={stage}
              onChange={(e) => {
                setStage(e.target.value);
                setLevel("");
              }}
              className="rounded-xl border border-slate-300 bg-white p-3"
            >
              <option value="">جميع الأطوار</option>
              {unique("stage").map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>

            <select
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white p-3"
            >
              <option value="">جميع المستويات</option>
              {unique("level")
                .filter(
                  (v) =>
                    !stage ||
                    resources.some((r) => r.stage === stage && r.level === v)
                )
                .map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
            </select>

            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white p-3"
            >
              <option value="">جميع المواد</option>
              {unique("subject").map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>

            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white p-3"
            >
              <option value="">جميع أنواع الموارد</option>
              {unique("resource_type").map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm text-slate-500">
              عدد النتائج: {filteredResources.length}
            </span>

            <button
              onClick={resetFilters}
              className="rounded-lg bg-slate-100 px-4 py-2 text-sm font-semibold hover:bg-slate-200"
            >
              إعادة ضبط البحث
            </button>
          </div>
        </div>

        <div className="mt-7">
          {loading ? (
            <div className="rounded-xl bg-white p-10 text-center">
              جارٍ تحميل الموارد...
            </div>
          ) : error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-700">
              {error}
            </div>
          ) : filteredResources.length === 0 ? (
            <div className="rounded-xl bg-white p-10 text-center">
              <p className="text-lg font-bold">لا توجد موارد مطابقة.</p>
              <p className="mt-2 text-sm text-slate-500">
                جرّب تغيير كلمات البحث أو الفلاتر.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {filteredResources.map((item) => {
                const resourceUrl = getResourceUrl(item);

                return (
                  <article
                    key={item.id}
                    className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                  >
                    <div className="mb-3 flex flex-wrap gap-2">
                      {item.stage && (
                        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs text-emerald-800">
                          {item.stage}
                        </span>
                      )}

                      {item.resource_type && (
                        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs text-blue-800">
                          {item.resource_type}
                        </span>
                      )}
                    </div>

                    <h3 className="text-lg font-bold leading-relaxed">
                      {item.title}
                    </h3>

                    <p className="mt-3 flex-1 text-sm leading-7 text-slate-600">
                      {item.description || "لا يوجد وصف متاح لهذا المورد."}
                    </p>

                    <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-600">
                      {item.level && <p>المستوى: {item.level}</p>}
                      {item.subject && <p>المادة: {item.subject}</p>}
                      <p>المصدر: {item.source_name}</p>
                    </div>

                    {resourceUrl ? (
                      <a
                        href={resourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-5 block rounded-xl bg-teal-700 px-4 py-3 text-center font-semibold text-white transition hover:bg-teal-800"
                      >
                        الاطلاع على المورد ↗
                      </a>
                    ) : (
                      <div className="mt-5 rounded-xl bg-slate-100 px-4 py-3 text-center text-sm text-slate-500">
                        الرابط غير متاح حالياً
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <footer className="mt-10 border-t bg-white py-6 text-center text-sm text-slate-500">
        EduDz — رفيق الأستاذ من التحضير إلى التقييم
      </footer>
    </main>
  );
}
