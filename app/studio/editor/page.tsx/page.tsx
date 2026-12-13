"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function StudioEditorPage() {
  const [content, setContent] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const result = localStorage.getItem("edudz_studio_result");

    if (result) {
      setContent(result);
    }
  }, []);

  function saveDocument() {
    localStorage.setItem("edudz_studio_result", content);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  async function copyDocument() {
    try {
      await navigator.clipboard.writeText(content);
      alert("تم نسخ الوثيقة بنجاح.");
    } catch {
      alert("تعذر النسخ. حدد النص وانسخه يدوياً.");
    }
  }

  function printDocument() {
    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      alert("يرجى السماح بفتح النوافذ المنبثقة.");
      return;
    }

    const escapedContent = content
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

    printWindow.document.write(`
      <!DOCTYPE html>
      <html lang="ar" dir="rtl">
      <head>
        <meta charset="UTF-8">
        <title>وثيقة EduDz</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            direction: rtl;
            text-align: right;
            line-height: 2;
            padding: 35px;
            color: #172033;
            white-space: pre-wrap;
          }
          @page {
            size: A4;
            margin: 20mm;
          }
        </style>
      </head>
      <body>${escapedContent}</body>
      </html>
    `);

    printWindow.document.close();
    printWindow.focus();

    setTimeout(() => {
      printWindow.print();
    }, 500);
  }

  return (
    <main dir="rtl" className="min-h-screen bg-slate-100">

      <header className="bg-emerald-950 text-white p-5">
        <div className="max-w-6xl mx-auto flex justify-between items-center flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold">
              محرر الوثائق الذكي
            </h1>
            <p className="text-emerald-100 text-sm mt-1">
              استوديو EduDz
            </p>
          </div>

          <Link
            href="/studio"
            className="bg-white text-emerald-950 px-4 py-2 rounded-lg font-semibold"
          >
            وثيقة جديدة
          </Link>
        </div>
      </header>

      <section className="max-w-6xl mx-auto p-4 md:p-8">

        <div className="bg-white rounded-2xl shadow-sm p-5 md:p-7">

          <div className="flex justify-between items-center flex-wrap gap-3 mb-5">
            <h2 className="text-xl font-bold">
              محتوى الوثيقة
            </h2>

            <span className="text-sm text-slate-500">
              {content.length} حرف
            </span>
          </div>

          {!content && (
            <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl mb-5 text-amber-800">
              لا توجد وثيقة حالياً. ارجع إلى الاستوديو وأنشئ وثيقة جديدة.
            </div>
          )}

          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={25}
            placeholder="ستظهر الوثيقة التي أنشأها الذكاء الاصطناعي هنا..."
            className="w-full border border-slate-300 rounded-xl p-5 leading-9 text-base outline-none focus:border-emerald-600 resize-y"
            style={{
              fontFamily: "Arial, sans-serif",
              minHeight: "500px",
            }}
          />

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-5">

            <button
              onClick={saveDocument}
              className="bg-emerald-700 text-white rounded-xl p-3 font-bold"
            >
              💾 حفظ التعديلات
            </button>

            <button
              onClick={copyDocument}
              disabled={!content}
              className="bg-slate-700 text-white rounded-xl p-3 font-bold disabled:opacity-50"
            >
              نسخ النص
            </button>

            <button
              onClick={printDocument}
              disabled={!content}
              className="bg-blue-700 text-white rounded-xl p-3 font-bold disabled:opacity-50"
            >
              طباعة / PDF
            </button>

            <Link
              href="/studio"
              className="bg-amber-500 text-white rounded-xl p-3 font-bold text-center"
            >
              إنشاء جديد
            </Link>

          </div>

          {saved && (
            <p className="text-emerald-700 font-semibold mt-4">
              تم حفظ التعديلات بنجاح.
            </p>
          )}

        </div>

      </section>

    </main>
  );
        }
