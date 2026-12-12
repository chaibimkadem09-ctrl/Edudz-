"use client";

import { useEffect, useState } from "react";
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
const [loading, setLoading] = useState(true);
const [error, setError] = useState("");
const [search, setSearch] = useState("");

async function loadResources() {
setLoading(true);
setError("");

const { data, error } = await supabase
  .from("resources")
  .select("*")
  .eq("is_published", true)
  .order("created_at", { ascending: false });

if (error) {
  setError(error.message);
  setResources([]);
} else {
  setResources((data || []) as Resource[]);
}

setLoading(false);

}

useEffect(() => {
loadResources();
}, []);

const filtered = resources.filter((item) =>
[
item.title,
item.description,
item.subject,
item.stage,
item.level,
item.resource_type,
]
.filter(Boolean)
.join(" ")
.toLowerCase()
.includes(search.toLowerCase())
);

return (
<main dir="rtl" className="min-h-screen bg-slate-50 px-4 py-8">
<div className="mx-auto max-w-6xl">
<header className="mb-8 rounded-3xl bg-gradient-to-l from-emerald-900 to-teal-700 p-7 text-white">
<h1 className="text-3xl font-bold">مكتبة EduDz</h1>
<p className="mt-3 text-emerald-100">
موارد تربوية تساعد الأستاذ من التحضير إلى التقييم.
</p>
</header>

    <input
      value={search}
      onChange={(e) => setSearch(e.target.value)}
      placeholder="ابحث عن درس أو مذكرة أو اختبار..."
      className="mb-6 w-full rounded-2xl border bg-white p-4 text-right outline-none focus:border-emerald-600"
    />

    <div className="mb-5 flex items-center justify-between">
      <h2 className="text-xl font-bold text-slate-800">
        الموارد التعليمية
      </h2>
      <span className="rounded-full bg-emerald-100 px-4 py-2 text-emerald-800">
        {resources.length} مورد
      </span>
    </div>

    {loading && (
      <p className="rounded-2xl bg-white p-6 text-center">
        جار تحميل الموارد...
      </p>
    )}

    {error && (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-red-700">
        <strong>تعذر تحميل الموارد</strong>
        <p dir="ltr" className="mt-2 break-words text-sm">
          {error}
        </p>
        <button
          onClick={loadResources}
          className="mt-4 rounded-xl bg-red-700 px-5 py-2 text-white"
        >
          إعادة المحاولة
        </button>
      </div>
    )}

    {!loading && !error && filtered.length === 0 && (
      <div className="rounded-2xl bg-white p-8 text-center text-slate-500">
        لا توجد موارد مطابقة للبحث حالياً.
      </div>
    )}

    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {filtered.map((item) => (
        <article
          key={item.id}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <span className="text-sm font-semibold text-emerald-700">
            {item.resource_type || "مورد تعليمي"}
          </span>

          <h3 className="mt-3 text-lg font-bold text-slate-900">
            {item.title}
          </h3>

          <p className="mt-3 text-sm leading-7 text-slate-600">
            {item.description || "لا يوجد وصف لهذا المورد."}
          </p>

          <div className="mt-4 space-y-2 text-sm text-slate-500">
            {item.stage && <p>الطور: {item.stage}</p>}
            {item.level && <p>المستوى: {item.level}</p>}
            {item.subject && <p>المادة: {item.subject}</p>}
            <p>المصدر: {item.source_name}</p>
          </div>

          {(item.file_url || item.source_url) && (
            <a
              href={item.file_url || item.source_url || "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 block rounded-xl bg-emerald-700 p-3 text-center font-bold text-white hover:bg-emerald-800"
            >
              فتح المورد
            </a>
          )}
        </article>
      ))}
    </div>
  </div>
</main>

);
}
