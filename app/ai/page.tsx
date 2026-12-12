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
  const [task, setTask] = useState("بحث عن موارد تعليمية");
  const [stage, setStage] = useState("الثانوي");
  const [level, setLevel] = useState("");
  const [subject, setSubject] = useState("الرياضيات");
  const [instruction, setInstruction] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function generate() {
    if (!instruction.trim()) {
      setMessage("يرجى كتابة ما تريد البحث عنه.");
      return;
    }

    setLoading(true);
    setMessage("");
    setResults([]);

    try {
      const { data, error } = await supabase.auth.getSession();

      if (error || !data.session) {
        setMessage("يرجى تسجيل الدخول أولاً.");
        return;
      }

      const query = [
        instruction.trim(),
        `المهمة: ${task}`,
        `الطور: ${stage}`,
        level ? `المستوى: ${level}` : "",
        `المادة: ${subject}`,
        "التعليم الجزائري"
      ].filter(Boolean).join(" ");

      const response = await fetch("/api/scout/search", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${data.session.access_token}`
        },
        body: JSON.stringify({ query })
      });

      const searchData = await response.json();

      if (!response.ok || !searchData.success) {
        setMessage(searchData.message || "تعذر تنفيذ البحث.");
        return;
      }

      setResults(searchData.results || []);

      if (!searchData.results?.length) {
        setMessage("لم نعثر على نتائج مناسبة.");
      } else {
        setMessage(
          `اكتمل البحث بنجاح. عثرنا على ${searchData.results.length} نتيجة.`
        );
      }

      await supabase.from("ai_jobs").insert({
        user_id: data.session.user.id,
        job_type: task,
        instruction: query,
        status: "completed"
      });

    } catch (error) {
      console.error(error);
      setMessage("حدث خطأ أثناء الاتصال بمحرك البحث.");
    } finally {
      setLoading(false);
    }
  }

  async function saveResults() {
    if (!results.length) return;

    setSaving(true);
    setMessage("");

    try {
      const { data, error } = await supabase.auth.getSession();

      if (error || !data.session) {
        setMessage("يرجى تسجيل الدخول أولاً.");
        return;
      }

      const response = await fetch("/api/scout/save", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${data.session.access_token}`
        },
        body: JSON.stringify({ results })
      });

      const saveData = await response.json();

      if (!response.ok || !saveData.success) {
        setMessage(saveData.message || "تعذر حفظ النتائج.");
        return;
      }

      setMessage(
        "تم إرسال النتائج إلى مكتبة EduDz بنجاح، وهي الآن في انتظار المراجعة."
      );

    } catch (error) {
      console.error(error);
      setMessage("حدث خطأ أثناء حفظ النتائج.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main dir="rtl" style={styles.page}>
      <header style={styles.header}>
        <Link href="/" style={styles.logo}>EduDz</Link>
        <Link href="/dashboard" style={styles.back}>
          لوحة التحكم ←
        </Link>
      </header>

      <section style={styles.hero}>
        <div style={{ fontSize: 50 }}>🤖</div>
        <h1>مساعد الأستاذ الذكي</h1>
        <p>
          ابحث عن الدروس والمذكرات والتمارين والمواضيع
          والمراجع التربوية من مختلف أنحاء الإنترنت.
        </p>
      </section>

      <section style={styles.container}>
        <div style={styles.panel}>
          <h2>ماذا تريد أن تبحث عنه؟</h2>

          <label style={styles.label}>نوع المهمة</label>
          <select
            value={task}
            onChange={(e) => setTask(e.target.value)}
            style={styles.input}
          >
            <option>بحث عن موارد تعليمية</option>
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

          <label style={styles.label}>عبارة البحث</label>
          <textarea
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            placeholder="مثال: أبحث عن مذكرات ودروس الدوال العددية..."
            style={styles.textarea}
          />

          <button
            onClick={generate}
            disabled={loading}
            style={styles.button}
          >
            {loading ? "جارٍ البحث..." : "🔎 ابدأ البحث"}
          </button>

          {message && (
            <p style={styles.message}>{message}</p>
          )}
        </div>

        {results.length > 0 && (
          <div style={styles.result}>
            <h2>نتائج البحث ({results.length})</h2>

            <button
              onClick={saveResults}
              disabled={saving}
              style={styles.saveButton}
            >
              {saving ? "جارٍ الحفظ..." : "📚 حفظ النتائج في مكتبة EduDz"}
            </button>

            {results.map((item, index) => (
              <article
                key={`${item.url}-${index}`}
                style={styles.resultItem}
              >
                <h3 style={styles.resultTitle}>
                  {item.title}
                </h3>

                <p style={styles.resultDescription}>
                  {item.content}
                </p>

                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={styles.resultLink}
                >
                  زيارة المصدر الأصلي ←
                </a>
              </article>
            ))}
          </div>
        )}

        <div style={styles.notice}>
          <strong>معلومات مهمة:</strong>
          <p>
            نتائج البحث روابط ومقتطفات من مصادرها الأصلية.
            تخضع الموارد للمراجعة والتحقق من الموثوقية
            وحقوق الاستخدام قبل اعتمادها أو إعادة نشرها.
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
    fontFamily: "Arial, sans-serif"
  },
  header: {
    background: "white",
    padding: "18px 6%",
    display: "flex",
    justifyContent: "space-between"
  },
  logo: {
    fontSize: 28,
    color: "#1764b0",
    fontWeight: 800,
    textDecoration: "none"
  },
  back: {
    color: "#1764b0",
    textDecoration: "none"
  },
  hero: {
    background: "linear-gradient(120deg,#124b83,#287fc4)",
    color: "white",
    textAlign: "center",
    padding: "45px 20px"
  },
  container: {
    maxWidth: 800,
    width: "90%",
    margin: "35px auto"
  },
  panel: {
    background: "white",
    padding: 25,
    borderRadius: 18,
    boxShadow: "0 5px 20px #0000000a"
  },
  label: {
    display: "block",
    marginTop: 20,
    marginBottom: 8,
    fontWeight: 700
  },
  input: {
    width: "100%",
    padding: 13,
    border: "1px solid #dce4ee",
    borderRadius: 9,
    fontSize: 15,
    boxSizing: "border-box",
    background: "white"
  },
  textarea: {
    width: "100%",
    minHeight: 140,
    padding: 13,
    border: "1px solid #dce4ee",
    borderRadius: 9,
    fontSize: 15,
    boxSizing: "border-box",
    resize: "vertical"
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
    cursor: "pointer"
  },
  saveButton: {
    width: "100%",
    padding: 14,
    margin: "15px 0",
    background: "#16845b",
    color: "white",
    border: "none",
    borderRadius: 10,
    fontSize: 16,
    fontWeight: 700,
    cursor: "pointer"
  },
  message: {
    padding: 12,
    background: "#eef4fb",
    borderRadius: 8,
    lineHeight: 1.8
  },
  result: {
    background: "white",
    padding: 25,
    borderRadius: 15,
    marginTop: 20
  },
  resultItem: {
    borderBottom: "1px solid #e5eaf1",
    padding: "18px 0"
  },
  resultTitle: {
    color: "#1764b0",
    fontSize: 18
  },
  resultDescription: {
    lineHeight: 1.9,
    color: "#526174"
  },
  resultLink: {
    color: "#1764b0",
    fontWeight: 700,
    textDecoration: "none"
  },
  notice: {
    background: "#fff7e8",
    padding: 18,
    borderRadius: 12,
    marginTop: 20,
    lineHeight: 1.8
  },
  footer: {
    textAlign: "center",
    padding: 25,
    color: "#718096"
  }
};
