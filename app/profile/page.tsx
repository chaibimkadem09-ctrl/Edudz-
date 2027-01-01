"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

export default function ProfilePage() {
  const router = useRouter();

  const [userId, setUserId] = useState("");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [stage, setStage] = useState("الثانوي");
  const [subject, setSubject] = useState("اللغة العربية");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadProfile() {
      const { data, error } = await supabase.auth.getUser();

      if (error || !data.user) {
        router.replace("/login");
        return;
      }

      const user = data.user;

      setUserId(user.id);
      setEmail(user.email || "");

      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      setName(
        profile?.display_name ||
        user.user_metadata?.full_name ||
        ""
      );

      setStage(profile?.stage || "الثانوي");
      setSubject(profile?.subject || "اللغة العربية");

      setLoading(false);
    }

    loadProfile();
  }, [router]);

  async function saveProfile() {
    if (!name.trim()) {
      setMessage("يرجى إدخال الاسم.");
      return;
    }

    setSaving(true);
    setMessage("");

    const { error } = await supabase
      .from("profiles")
      .upsert({
        id: userId,
        display_name: name.trim(),
        stage,
        subject,
      });

    if (error) {
      setMessage("تعذر حفظ المعلومات: " + error.message);
    } else {
      await supabase.auth.updateUser({
        data: { full_name: name.trim() },
      });

      setMessage("تم حفظ معلوماتك بنجاح.");
    }

    setSaving(false);
  }

  async function changePassword() {
    if (password.length < 8) {
      setMessage("كلمة المرور يجب أن تتكون من 8 أحرف على الأقل.");
      return;
    }

    setSaving(true);

    const { error } = await supabase.auth.updateUser({
      password,
    });

    if (error) {
      setMessage("تعذر تغيير كلمة المرور: " + error.message);
    } else {
      setPassword("");
      setMessage("تم تغيير كلمة المرور بنجاح.");
    }

    setSaving(false);
  }

  async function logout() {
    await supabase.auth.signOut();
    router.replace("/login");
  }

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: 70 }} dir="rtl">
        جارٍ تحميل الملف الشخصي...
      </div>
    );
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
        <div style={styles.avatar}>👤</div>
        <h1>ملفي الشخصي</h1>
        <p>إدارة معلوماتك المهنية وحسابك في EduDz</p>
      </section>

      <section style={styles.container}>
        <div style={styles.card}>
          <h2>المعلومات الشخصية</h2>

          <label style={styles.label}>الاسم الكامل</label>
          <input
            style={styles.input}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="أدخل اسمك الكامل"
          />

          <label style={styles.label}>البريد الإلكتروني</label>
          <input
            style={{ ...styles.input, background: "#f1f3f6" }}
            value={email}
            readOnly
          />

          <label style={styles.label}>الطور التعليمي</label>
          <select
            style={styles.input}
            value={stage}
            onChange={(e) => setStage(e.target.value)}
          >
            <option>التحضيري</option>
            <option>الابتدائي</option>
            <option>المتوسط</option>
            <option>الثانوي</option>
          </select>

          <label style={styles.label}>المادة التعليمية</label>
          <select
            style={styles.input}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          >
            <option>اللغة العربية</option>
            <option>الرياضيات</option>
            <option>العلوم الفيزيائية</option>
            <option>علوم الطبيعة والحياة</option>
            <option>التربية العلمية والتكنولوجية</option>
            <option>اللغة الأمازيغية</option>
            <option>اللغة الفرنسية</option>
            <option>اللغة الإنجليزية</option>
            <option>اللغة الإسبانية</option>
            <option>اللغة الألمانية</option>
            <option>اللغة الإيطالية</option>
            <option>التاريخ والجغرافيا</option>
            <option>الفلسفة</option>
            <option>العلوم الإسلامية</option>
            <option>التربية المدنية</option>
            <option>التسيير المحاسبي والمالي</option>
            <option>الاقتصاد والمناجمنت</option>
            <option>القانون</option>
            <option>الهندسة المدنية</option>
            <option>الهندسة الكهربائية</option>
            <option>الهندسة الميكانيكية</option>
            <option>هندسة الطرائق</option>
            <option>الإعلام الآلي</option>
            <option>التربية الفنية</option>
            <option>التربية الموسيقية</option>
            <option>التربية البدنية والرياضية</option>
            <option>أنشطة التربية التحضيرية</option>
            <option>مواد أخرى</option>
            <option>العلوم الطبيعية</option>
            <option>الفيزياء</option>
          </select>

          <button
            onClick={saveProfile}
            disabled={saving}
            style={styles.button}
          >
            {saving ? "جارٍ الحفظ..." : "حفظ المعلومات"}
          </button>
        </div>

        <div style={styles.card}>
          <h2>تغيير كلمة المرور</h2>

          <label style={styles.label}>كلمة المرور الجديدة</label>
          <input
            type="password"
            style={styles.input}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="8 أحرف على الأقل"
          />

          <button
            onClick={changePassword}
            disabled={saving}
            style={styles.secondaryButton}
          >
            تغيير كلمة المرور
          </button>
        </div>

        {message && (
          <div style={styles.message}>
            {message}
          </div>
        )}

        <button onClick={logout} style={styles.logout}>
          تسجيل الخروج من الحساب
        </button>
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
    padding: 40,
  },
  avatar: {
    fontSize: 50,
  },
  container: {
    maxWidth: 700,
    width: "90%",
    margin: "35px auto",
  },
  card: {
    background: "white",
    padding: 25,
    borderRadius: 16,
    marginBottom: 20,
    boxShadow: "0 5px 20px #00000008",
  },
  label: {
    display: "block",
    marginTop: 18,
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
  button: {
    width: "100%",
    padding: 14,
    marginTop: 22,
    background: "#1764b0",
    color: "white",
    border: "none",
    borderRadius: 9,
    fontWeight: 700,
    cursor: "pointer",
  },
  secondaryButton: {
    width: "100%",
    padding: 14,
    marginTop: 20,
    background: "#15966a",
    color: "white",
    border: "none",
    borderRadius: 9,
    fontWeight: 700,
    cursor: "pointer",
  },
  message: {
    background: "#e8f4ff",
    color: "#1764b0",
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
    lineHeight: 1.8,
  },
  logout: {
    width: "100%",
    padding: 14,
    background: "#fff0f0",
    color: "#c0392b",
    border: "none",
    borderRadius: 9,
    fontWeight: 700,
    cursor: "pointer",
  },
  footer: {
    textAlign: "center",
    padding: 25,
    color: "#718096",
  },
};
