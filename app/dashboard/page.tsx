"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

const services = [
  {
    icon: "📚",
    title: "المكتبة التعليمية",
    description: "الدروس والمذكرات والاختبارات لجميع الأطوار.",
    href: "/resources",
  },
  {
    icon: "🤖",
    title: "مساعد الذكاء الاصطناعي",
    description: "تحضير الدروس وإنشاء التمارين والاختبارات.",
    href: "/ai",
  },
  {
    icon: "🎓",
    title: "فضاء الترسيم",
    description: "موارد ووثائق مهنية لمرافقة الأستاذ.",
    href: "/tenure",
  },
  {
    icon: "👤",
    title: "ملفي الشخصي",
    description: "إدارة معلوماتك المهنية وحسابك.",
    href: "/profile",
  },
];

export default function Dashboard() {
  const router = useRouter();
  const [name, setName] = useState("الأستاذ");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadUser() {
      const { data, error } = await supabase.auth.getUser();

      if (error || !data.user) {
        router.replace("/login");
        return;
      }

      const user = data.user;

      const { data: profile } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", user.id)
        .maybeSingle();

      setName(
        profile?.display_name ||
        user.user_metadata?.full_name ||
        user.email?.split("@")[0] ||
        "الأستاذ"
      );

      setLoading(false);
    }

    loadUser();
  }, [router]);

  async function logout() {
    await supabase.auth.signOut();
    router.replace("/login");
  }

  if (loading) {
    return (
      <main dir="rtl" style={styles.loading}>
        جارٍ تحميل فضائك المهني...
      </main>
    );
  }

  return (
    <main dir="rtl" style={styles.page}>
      <header style={styles.header}>
        <div>
          <h1 style={styles.logo}>EduDz</h1>
          <p style={styles.tagline}>
            رفيق الأستاذ من التحضير إلى التقييم
          </p>
        </div>

        <button onClick={logout} style={styles.logout}>
          تسجيل الخروج
        </button>
      </header>

      <section style={styles.welcome}>
        <div>
          <p>فضاؤك المهني والتربوي</p>
          <h2>مرحباً بك، {name} 👋</h2>
          <p>اختر الخدمة التي تريد استعمالها.</p>
        </div>
        <div style={{ fontSize: 60 }}>🎓</div>
      </section>

      <section style={styles.content}>
        <h2>خدمات EduDz</h2>
        <p style={{ color: "#718096" }}>
          جميع أدوات الأستاذ في مكان واحد.
        </p>

        <div style={styles.grid}>
          {services.map((service) => (
            <Link
              href={service.href}
              key={service.href}
              style={styles.card}
            >
              <div style={styles.icon}>{service.icon}</div>
              <h3>{service.title}</h3>
              <p>{service.description}</p>
              <span style={styles.open}>
                الدخول إلى القسم ←
              </span>
            </Link>
          ))}
        </div>
      </section>

      <footer style={styles.footer}>
        <strong>EduDz</strong>
        <p>منصة تربوية جزائرية لخدمة الأستاذ.</p>
        <small>جميع الحقوق محفوظة © 2026</small>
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
  loading: {
    textAlign: "center",
    padding: 80,
    direction: "rtl",
  },
  header: {
    background: "white",
    padding: "18px 6%",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 15,
  },
  logo: {
    color: "#1764b0",
    fontSize: 30,
    margin: 0,
    fontWeight: 800,
  },
  tagline: {
    color: "#718096",
    fontSize: 12,
    margin: "5px 0",
  },
  logout: {
    background: "#fff0f0",
    color: "#c0392b",
    border: "none",
    borderRadius: 9,
    padding: "12px 18px",
    cursor: "pointer",
  },
  welcome: {
    margin: "30px auto",
    width: "88%",
    maxWidth: 1100,
    padding: 30,
    borderRadius: 20,
    background: "linear-gradient(120deg,#124b83,#287fc4)",
    color: "white",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
  },
  content: {
    width: "88%",
    maxWidth: 1100,
    margin: "45px auto",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit,minmax(230px,1fr))",
    gap: 20,
    marginTop: 25,
  },
  card: {
    background: "white",
    borderRadius: 16,
    padding: 24,
    textDecoration: "none",
    color: "#20334d",
    boxShadow: "0 5px 20px #0000000c",
    border: "1px solid #edf0f5",
  },
  icon: {
    fontSize: 38,
  },
  open: {
    display: "block",
    color: "#1764b0",
    fontWeight: 700,
    marginTop: 20,
  },
  footer: {
    textAlign: "center",
    padding: 30,
    background: "white",
    color: "#718096",
    marginTop: 60,
  },
};
