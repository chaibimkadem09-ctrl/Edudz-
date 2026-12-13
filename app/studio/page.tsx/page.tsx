"use client";

import { useState } from "react";
import Link from "next/link";

const documentTypes = [
  "مذكرة درس",
  "سلسلة تمارين",
  "فرض أو اختبار",
  "موضوع امتحان",
  "أنشطة تعليمية",
  "وضعية إدماجية",
  "حل مفصل وسلم تنقيط",
  "درس نموذجي للترسيم",
];

const stages = [
  "التحضيري",
  "الابتدائي",
  "المتوسط",
  "الثانوي",
];

const subjects = [
  "الرياضيات",
  "اللغة العربية",
  "اللغة الفرنسية",
  "اللغة الإنجليزية",
  "العلوم الفيزيائية",
  "علوم الطبيعة والحياة",
  "التاريخ والجغرافيا",
  "مواد أخرى",
];

export default function StudioPage() {
  const [type, setType] = useState("مذكرة درس");
  const [stage, setStage] = useState("الثانوي");
  const [level, setLevel] = useState("السنة الثانية");
  const [subject, setSubject] = useState("الرياضيات");
  const [prompt, setPrompt] = useState("");
  const [difficulty, setDifficulty] = useState("متوسط");
  const [loading, setLoading] = useState(false);

  async function generateDocument() {
    if (!prompt.trim()) {
      alert("يرجى كتابة تفاصيل الوثيقة المطلوبة");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/studio/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type,
          stage,
          level,
          subject,
          difficulty,
          prompt,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "تعذر إنشاء الوثيقة");
      }

      if (data.content) {
        localStorage.setItem("edudz_studio_result", data.content);
        window.location.href = "/studio/editor";
      }
    } catch (error: any) {
      alert(error.message || "حدث خطأ أثناء إنشاء الوثيقة");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main dir="rtl" className="min-h-screen bg-slate-50 text-slate-800">
      <header className="bg-gradient-to-l from-emerald-950 to-emerald-700 text-white px-6 py-10">
        <div className="max-w-6xl mx-auto">
          <Link href="/dashboard" className="text-emerald-100 text-sm">
            ← العودة إلى لوحة التحكم
          </Link>

          <h1 className="text-3xl md:text-4xl font-bold mt-6">
            ✨ استوديو EduDz الذكي
          </h1>

          <p className="mt-3 text-emerald-100 text-lg">
            من فكرتك إلى وثيقة تربوية جاهزة للتحرير والطباعة.
          </p>
        </div>
      </header>

      <section className="max-w-5xl mx-auto px-4 py-10">
        <div className="bg-white rounded-2xl shadow-lg border p-6 md:p-9">
          <h2 className="text-xl font-bold mb-6">
            إعداد الوثيقة التربوية
          </h2>

          <div className="grid md:grid-cols-2 gap-5">
            <div>
              <label className="block font-semibold mb-2">
                نوع الوثيقة
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full border rounded-xl p-3 bg-white"
              >
                {documentTypes.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold mb-2">
                الطور التعليمي
              </label>
              <select
                value={stage}
                onChange={(e) => setStage(e.target.value)}
                className="w-full border rounded-xl p-3 bg-white"
              >
                {stages.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold mb-2">
                المستوى الدراسي
              </label>
              <input
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                placeholder="مثال: السنة الثانية ثانوي"
                className="w-full border rounded-xl p-3"
              />
            </div>

            <div>
              <label className="block font-semibold mb-2">
                المادة التعليمية
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full border rounded-xl p-3 bg-white"
              >
                {subjects.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold mb-2">
                مستوى الصعوبة
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full border rounded-xl p-3 bg-white"
              >
                <option>سهل</option>
                <option>متوسط</option>
                <option>متقدم</option>
                <option>متدرج</option>
              </select>
            </div>
          </div>

          <div className="mt-7">
            <label className="block font-semibold mb-2">
              صف بالتفصيل ما تريد إنشاءه
            </label>

            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={7}
              placeholder="مثال: أنشئ مذكرة درس حول الاشتقاقية للسنة الثانية ثانوي علوم تجريبية، تتضمن وضعية انطلاق، الأهداف التعليمية، مراحل بناء التعلمات، أنشطة تطبيقية وتقويماً ختامياً..."
              className="w-full border rounded-xl p-4 resize-y leading-8"
            />
          </div>

          <button
            onClick={generateDocument}
            disabled={loading}
            className="mt-7 w-full rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-bold py-4 text-lg"
          >
            {loading ? "جارٍ إنشاء الوثيقة..." : "✨ إنشاء الوثيقة بالذكاء الاصطناعي"}
          </button>

          <p className="text-center text-sm text-slate-500 mt-4">
            يمكنك تعديل تفاصيل طلبك للحصول على وثيقة أقرب إلى احتياجاتك.
          </p>
        </div>
      </section>
    </main>
  );
}
