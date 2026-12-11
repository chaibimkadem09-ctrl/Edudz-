"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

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

  const cards = [
    {
      icon: "📚",
      title: "المكتبة التعليمية",
      desc: "مذكرات ودروس ومواضيع لجميع الأطوار التعليمية.",
      color: "#e8f1ff",
      status: "قريباً",
    },
    {
      icon: "🤖",
      title: "مساعد الذكاء الاصطناعي",
      desc: "إعداد الدروس والاختبارات وتعديل الوثائق التربوية.",
      color: "#e9f8ef",
      status: "قريباً",
    },
    {
      icon: "🎓",
      title: "فضاء الترسيم",
      desc: "دروس نموذجية ووثائق وأعمال موجهة للأساتذة.",
      color: "#fff2df",
      status: "قريباً",
    },
    {
      icon: "👤",
      title: "ملفي الشخصي",
      desc: "إدارة معلومات حسابك وإعداداتك الشخصية.",
      color: "#f2eaff",
      status: "قريباً",
    },
  ];

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: 80, direction: "rtl" }}>
        جارٍ تحميل لوحة التحكم...
      </div>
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
          <p style={{ margin: 0, color: "#dce9ff" }}>
            مرحباً بك في فضائك التعليمي
          </p>
          <h2 style={{ fontSize: 27, margin: "12px 0" }}>
            أهلاً بك، {name} 👋
          </h2>
          <p style={{ margin: 0, lineHeight: 1.8 }}>
            كل الأدوات والموارد التي تحتاجها في مسارك المهني تجدها هنا.
          </p>
        </div>
        <div style={styles.welcomeIcon}>🎓</div>
      </section>

      <section style={styles.section}>
        <h2 style={styles.sectionTitle}>فضاؤك المهني</h2>
        <p style={styles.sectionDesc}>
          اختر الخدمة التي تريد الوصول إليها.
        </p>

        <div style={styles.grid}>
          {cards.map((card, index) => (
            <div key={index} style={styles.card}>
              <div
                style={{
                  ...styles.icon,
                  background: card.color,
                }}
              >
                {card.icon}
              </div>

              <h3 style={styles.cardTitle}>{card.title}</h3>

              <p style={styles.cardDesc}>{card.desc}</p>

              <span style={styles.badge}>{card.status}</span>
            </div>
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
    color: "#1d2b45",
    fontFamily: "Arial, sans-serif",
  },
  header: {
    background: "#ffffff",
    padding: "18px 6%",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 15,
    boxShadow: "0 2px 12px #0000000a",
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
    margin: "5px 0 0",
  },
  logout: {
    background: "#fff0f0",
    color: "#c0392b",
    border: "none",
    borderRadius: 9,
    padding: "12px 18px",
    cursor: "pointer",
    fontWeight: 700,
  },
  welcome: {
    margin: "30px auto",
    width: "88%",
    maxWidth: 1100,
    padding: "35px",
    borderRadius: 20,
    background: "linear-gradient(120deg, #124b83, #287fc4)",
    color: "white",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 20,
    boxSizing: "border-box",
  },
  welcomeIcon: {
    fontSize: 65,
  },
  section: {
    width: "88%",
    maxWidth: 1100,
    margin: "45px auto",
  },
  sectionTitle: {
    fontSize: 24,
    marginBottom: 8,
  },
  sectionDesc: {
    color: "#718096",
    marginBottom: 25,
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: 20,
  },
  card: {
    background: "white",
    borderRadius: 16,
    padding: 23,
    boxShadow: "0 5px 20px #1d2b450c",
    border: "1px solid #edf0f5",
  },
  icon: {
    width: 58,
    height: 58,
    borderRadius: 14,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 29,
  },
  cardTitle: {
    fontSize: 18,
    margin: "18px 0 10px",
  },
  cardDesc: {
    color: "#718096",
    lineHeight: 1.8,
    fontSize: 14,
    minHeight: 55,
  },
  badge: {
    display: "inline-block",
    marginTop: 12,
    padding: "7px 13px",
    borderRadius: 20,
    background: "#eef4fb",
    color: "#1764b0",
    fontSize: 12,
    fontWeight: 700,
  },
  footer: {
    textAlign: "center",
    padding: 30,
    background: "#ffffff",
    color: "#718096",
    marginTop: 60,
    lineHeight: 1.8,
  },
};
