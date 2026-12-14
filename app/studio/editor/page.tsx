"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function StudioEditorPage() {
  const [content, setContent] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const result = localStorage.getItem("edudz_studio_result");
    if (result) setContent(result);
  }, []);

  function saveContent() {
    localStorage.setItem("edudz_studio_result", content);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  async function copyContent() {
    await navigator.clipboard.writeText(content);
    alert("تم نسخ الوثيقة بنجاح.");
  }

  function printContent() {
    window.print();
  }

  return (
    <main dir="rtl" className="min-h-screen bg-slate-100 p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        <Link href="/studio" className="text-emerald-700 font-semibold">
          ← العودة إلى استوديو EduDz
        </Link>

        <div className="bg-white rounded-2xl shadow-lg p-5 md:p-8 mt-5">
          <h1 className="text-2xl font-bold text-emerald-900 mb-2">
            محرر الوثائق التربوية
          </h1>

          <p className="text-slate-500 mb-6">
            يمكنك تعديل الوثيقة وحفظها أو طباعتها.
          </p>

          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={22}
            className="w-full border rounded-xl p-4 leading-8 text-slate-800"
            placeholder="سيظهر محتوى الوثيقة هنا..."
          />

          <div className="flex flex-wrap gap-3 mt-5">
            <button
              onClick={saveContent}
              className="bg-emerald-700 text-white rounded-xl px-5 py-3"
            >
              حفظ الوثيقة
            </button>

            <button
              onClick={copyContent}
              className="bg-blue-700 text-white rounded-xl px-5 py-3"
            >
              نسخ النص
            </button>

            <button
              onClick={printContent}
              className="bg-slate-700 text-white rounded-xl px-5 py-3"
            >
              طباعة / PDF
            </button>
          </div>

          {saved && (
            <p className="text-emerald-700 mt-4">
              تم حفظ الوثيقة بنجاح.
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
