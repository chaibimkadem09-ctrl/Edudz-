"use client";

import { useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

export default function AIPage() {
  const [task, setTask] = useState("تحضير درس");
  const [stage, setStage] = useState("الثانوي");
  const [level, setLevel] = useState("");
  const [subject, setSubject] = useState("الرياضيات");
  const [instruction, setInstruction] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function generate() {
    if (!instruction.trim()) {
      setMessage("يرجى كتابة تفاصيل العمل المطلوب.");
      return;
    }

    setLoading(true);
    setMessage("");
    setResult("");

    try {
      const { data } = await supabase.auth.getUser();

      if (!data.user) {
        setMessage("يرجى تسجيل الدخول أولاً.");
        return;
      }

      const { error } = await supabase.from("ai_jobs").insert({
        user_id: data.user.id,
        job_type: task,
        instruction: `${instruction}\nالطور: ${stage}\nالمستوى: ${level}\nالمادة: ${subject}`,
        status: "pending",
      });

      if (error) {
        setMessage("تعذر حفظ طلبك. يرجى المحاولة مجدداً.");
      } else {
        setMessage(
          "تم تسجيل طلبك بنجاح. سيتم تفعيل التوليد المباشر بعد ربط محرك الذكاء الاصطناعي بالخادم."
        );
      }
    } catch {
      setMessage("حدث خطأ أثناء إرسال الطلب.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main dir="rtl" style={styles.page}>
      <header style={styles.header}>
        <Link href="/" style={styles.logo}>EduDz</Link>
        <Link href="/dashboard" style={styles.back}>لوحة التحكم ←</Link>
      </header>

      <section style={styles.hero}>
        <div style={{ fontSize: 50 }}>🤖</div>
        <h1>مساعد الأستاذ الذكي</h1>
        <p>ذكاء اصطناعي يساعدك في التحضير والتدريس والتقييم.</p>
      </section>

      <section style={styles.container}>
        <div style={styles.panel}>
          <h2>ماذا تريد أن تنجز اليوم؟</h2>

          <label style={styles.label}>نوع المهمة</label>
          <select
            value={task}
            onChange={(e) => setTask(e.target.value)}
            style={styles.input}
          >
            <option>تحضير درس</option>
            <option>إنشاء اختبار</option>
            <option>إنشاء تمارين</option>
            <option>حل موضوع</option>
            <option>إعداد سلم التنقيط</option>
            <option>إعداد مذكرة تربوية</option>
            <option>تعديل وثيقة تعليمية</option>
          </select>

          <label style={styles.label}>الطور التعليمي</label>
          <select
            value={stage}
            onChange={(e) => setStage(e.target.value)}
            style={styles.input}
          >
            <option>التحضيري</option>
            <option>الابتدائي</option>
            <option>المتوسط</option>
            <option>الثانوي</option>
          </select>

          <label style={styles.label}>المستوى</label>
          <input
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            placeholder="مثال: السنة الثانية ثانوي"
            style={styles.input}
          />

          <label style={styles.label}>المادة</label>
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            style={styles.input}
          />

          <label style={styles.label}>تفاصيل الطلب</label>
          <textarea
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            placeholder="اكتب هنا بالتفصيل ما تريد من المساعد الذكي..."
            style={styles.textarea}
          />

          <button
            onClick={generate}
            disabled={loading}
            style={styles.button}
          >
            {loading ? "جارٍ الإرسال..." : "إرسال الطلب"}
          </button>

          {message && <p style={styles.message}>{message}</p>}
        </div>

        {result && (
          <div style={styles.result}>
            <h2>النتيجة</h2>
            <pre style={{ whiteSpace: "pre-wrap" }}>{result}</pre>
          </div>
        )}

        <div style={styles.notice}>
          <strong>تنبيه:</strong>
          <p>
            هذه الواجهة تسجل الطلبات في قاعدة البيانات.
            التوليد الفعلي للإجابات يحتاج إلى ربط محرك ذكاء اصطناعي
            آمن بالخادم، وسيكون ذلك في المرحلة التقنية التالية.
          </p>
        </div>
      </section>

      <footer style={styles.footer}>
        EduDz — رفيق الأستاذ من التحضير إلى التقييم
      </footer>
    </main>
  );
}

const styles: { [key: string]: React.CSSProperties } = {
  page: {
    minHeight: "100vh",
    background: "#f5f7fb",
    color: "#20334d",
    fontFamily: "Arial, sans-serif",
  },
  header: {
    background: "white",
    padding: "18px 6%",
    display: "flex",
    justifyContent: "space-between",
  },
  logo: {
    fontSize: 28,
    color: "#1764b0",
    fontWeight: 800,
    textDecoration: "none",
  },
  back: {
    color: "#1764b0",
    textDecoration: "none",
  },
  hero: {
    background: "linear-gradient(120deg,#124b83,#287fc4)",
    color: "white",
    textAlign: "center",
    padding: "45px 20px",
  },
  container: {
    maxWidth: 800,
    width: "90%",
    margin: "35px auto",
  },
  panel: {
    background: "white",
    padding: 25,
    borderRadius: 18,
    boxShadow: "0 5px 20px #0000000a",
  },
  label: {
    display: "block",
    marginTop: 20,
    marginBottom: 8,
    fontWeight: 700,
  },
  input: {
    width: "100%",
    padding: 13,
    border: "1px solid #dce4ee",
    borderRadius: 9,
    fontSize: 15,
    boxSizing: "border-box",
    background: "white",
  },
  textarea: {
    width: "100%",
    minHeight: 140,
    padding: 13,
    border: "1px solid #dce4ee",
    borderRadius: 9,
    fontSize: 15,
    boxSizing: "border-box",
    resize: "vertical",
  },
  button: {
    width: "100%",
    padding: 15,
    marginTop: 22,
    background: "#1764b0",
    color: "white",
    border: "none",
    borderRadius: 10,
    fontSize: 16,
    fontWeight: 700,
    cursor: "pointer",
  },
  message: {
    padding: 12,
    background: "#eef4fb",
    borderRadius: 8,
    lineHeight: 1.8,
  },
  result: {
    background: "white",
    padding: 25,
    borderRadius: 15,
    marginTop: 20,
  },
  notice: {
    background: "#fff7e8",
    padding: 18,
    borderRadius: 12,
    marginTop: 20,
    lineHeight: 1.8,
  },
  footer: {
    textAlign: "center",
    padding: 25,
    color: "#718096",
  },
};
