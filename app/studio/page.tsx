"use client";

import { useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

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
  "اللغة العربية",
  "الرياضيات",
  "العلوم الفيزيائية",
  "علوم الطبيعة والحياة",
  "التربية العلمية والتكنولوجية",
  "اللغة الأمازيغية",
  "اللغة الفرنسية",
  "اللغة الإنجليزية",
  "اللغة الإسبانية",
  "اللغة الألمانية",
  "اللغة الإيطالية",
  "التاريخ والجغرافيا",
  "الفلسفة",
  "العلوم الإسلامية",
  "التربية المدنية",
  "التسيير المحاسبي والمالي",
  "الاقتصاد والمناجمنت",
  "القانون",
  "الهندسة المدنية",
  "الهندسة الكهربائية",
  "الهندسة الميكانيكية",
  "هندسة الطرائق",
  "الإعلام الآلي",
  "التربية الفنية",
  "التربية الموسيقية",
  "التربية البدنية والرياضية",
  "أنشطة التربية التحضيرية",
  "مواد أخرى",
];

export default function StudioPage() {
  const [type, setType] = useState("مذكرة درس");
  const [stage, setStage] = useState("الثانوي");
  const [level, setLevel] = useState("السنة الثانية ثانوي");
  const [subject, setSubject] = useState("اللغة العربية");
  const [difficulty, setDifficulty] = useState("متوسط");
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);

  async function generateDocument() {
    if (!prompt.trim()) {
      alert("يرجى كتابة تفاصيل الوثيقة المطلوبة.");
      return;
    }

    setLoading(true);

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session?.access_token) {
        throw new Error("يرجى تسجيل الدخول مجدداً.");
      }

      const response = await fetch("/api/studio/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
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
        throw new Error(data.error || "تعذر إنشاء الوثيقة.");
      }

      if (!data.content) {
        throw new Error("لم يتم استلام محتوى الوثيقة.");
      }

      localStorage.setItem("edudz_studio_result", data.content);

      window.location.href = "/studio/editor";

    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "حدث خطأ أثناء إنشاء الوثيقة.";

      alert(message);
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
            من فكرتك إلى وثيقة تربوية قابلة للتحرير والطباعة.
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
                className="w-full border rounded-xl p-3"
                placeholder="مثال: السنة الثانية ثانوي"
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
              اكتب طلبك بالتفصيل
            </label>

            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={8}
              placeholder="مثال: أنشئ مذكرة درس حول الاشتقاقية للسنة الثانية ثانوي علوم تجريبية، تتضمن الأهداف التعليمية ووضعية الانطلاق ومراحل بناء التعلمات وأنشطة تطبيقية وتقويماً ختامياً..."
              className="w-full border rounded-xl p-4 resize-y leading-8"
            />

          </div>

          <button
            onClick={generateDocument}
            disabled={loading}
            className="mt-7 w-full rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-bold py-4 text-lg"
          >
            {loading
              ? "جارٍ إنشاء الوثيقة..."
              : "✨ إنشاء الوثيقة بالذكاء الاصطناعي"}
          </button>

          <p className="text-center text-sm text-slate-500 mt-4">
            راجع الوثيقة الناتجة وتحقق من مطابقتها للمنهاج قبل اعتمادها.
          </p>

        </div>

      </section>

    </main>
  );
        }
