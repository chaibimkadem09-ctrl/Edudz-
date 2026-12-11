"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

type Resource = {
  id: number;
  title: string;
  description: string | null;
  stage: string | null;
  level: string | null;
  subject: string | null;
  resource_type: string | null;
  source_url: string | null;
  file_url: string | null;
};

export default function ResourcesPage() {
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [stage, setStage] = useState("الكل");
  const [subject, setSubject] = useState("الكل");
  const [search, setSearch] = useState("");

  useEffect(() => {
    async function loadResources() {
      const { data, error } = await supabase
        .from("resources")
        .select(
          "id,title,description,stage,level,subject,resource_type,source_url,file_url"
        )
        .eq("is_published", true)
        .order("created_at", { ascending: false });

      if (!error && data) {
        setResources(data as Resource[]);
      }

      setLoading(false);
    }

    loadResources();
  }, []);

  const filteredResources = resources.filter((item) => {
    const matchesStage =
      stage === "الكل" || item.stage === stage;

    const matchesSubject =
      subject === "الكل" || item.subject === subject;

    const matchesSearch =
      `${item.title} ${item.description || ""} ${item.level || ""}`
        .toLowerCase()
        .includes(search.toLowerCase());

    return matchesStage && matchesSubject && matchesSearch;
  });

  const stages = [
    "الكل",
    "التحضيري",
    "الابتدائي",
    "المتوسط",
    "الثانوي",
  ];

  const subjects = [
    "الكل",
    "الرياضيات",
    "اللغة العربية",
    "اللغة الفرنسية",
    "العلوم الطبيعية",
    "الفيزياء",
    "التاريخ والجغرافيا",
  ];

  return (
    <main dir="rtl" style={styles.page}>
      <header style={styles.header}>
        <Link href="/" style={styles.logo}>
          EduDz
        </Link>

        <Link href="/dashboard" style={styles.back}>
          لوحة التحكم ←
        </Link>
      </header>

      <section style={styles.hero}>
        <span style={styles.label}>فضاء الأستاذ الجزائري</span>

        <h1>المكتبة التعليمية</h1>

        <p>
          موارد تربوية ومذكرات ودروس ومواضيع تساعدك في التحضير والتقييم.
        </p>

        <div style={styles.searchBox}>
          <input
            type="search"
            placeholder="ابحث عن درس أو مذكرة أو موضوع..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={styles.search}
          />
        </div>
      </section>

      <section style={styles.content}>
        <h2>اختر الطور التعليمي</h2>

        <div style={styles.filters}>
          {stages.map((item) => (
            <button
              key={item}
              onClick={() => setStage(item)}
              style={{
                ...styles.filterButton,
                ...(stage === item ? styles.activeFilter : {}),
              }}
            >
              {item}
            </button>
          ))}
        </div>

        <h2 style={{ marginTop: 30 }}>المادة التعليمية</h2>

        <div style={styles.filters}>
          {subjects.map((item) => (
            <button
              key={item}
              onClick={() => setSubject(item)}
              style={{
                ...styles.filterButton,
                ...(subject === item ? styles.activeFilter : {}),
              }}
            >
              {item}
            </button>
          ))}
        </div>

        <div style={styles.resultsHeader}>
          <h2>الموارد المتاحة</h2>
          <span>{filteredResources.length} مورد</span>
        </div>

        {loading ? (
          <p style={styles.message}>جارٍ تحميل الموارد...</p>
        ) : filteredResources.length === 0 ? (
          <div style={styles.empty}>
            <div style={{ fontSize: 45 }}>📚</div>
            <h3>لا توجد موارد منشورة حالياً</h3>
            <p>
              ستظهر هنا الدروس والمذكرات والمواضيع بعد إضافتها إلى المكتبة.
            </p>
          </div>
        ) : (
          <div style={styles.grid}>
            {filteredResources.map((item) => (
              <article key={item.id} style={styles.card}>
                <div style={styles.cardIcon}>📄</div>

                <span style={styles.resourceType}>
                  {item.resource_type || "مورد تعليمي"}
                </span>

                <h3>{item.title}</h3>

                <p style={styles.description}>
                  {item.description || "لا يوجد وصف لهذا المورد."}
                </p>

                <div style={styles.details}>
                  {item.stage && <span>{item.stage}</span>}
                  {item.level && <span>{item.level}</span>}
                  {item.subject && <span>{item.subject}</span>}
                </div>

                {(item.file_url || item.source_url) && (
                  <a
                    href={item.file_url || item.source_url || "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={styles.download}
                  >
                    عرض / تحميل المورد ↗
                  </a>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <footer style={styles.footer}>
        <h3>EduDz</h3>
        <p>رفيق الأستاذ من التحضير إلى التقييم</p>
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
  header: {
    background: "white",
    padding: "18px 6%",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  logo: {
    fontSize: 30,
    fontWeight: 800,
    color: "#1764b0",
    textDecoration: "none",
  },
  back: {
    color: "#1764b0",
    textDecoration: "none",
    fontWeight: 700,
  },
  hero: {
    background: "linear-gradient(120deg,#124b83,#287fc4)",
    color: "white",
    textAlign: "center",
    padding: "55px 20px",
  },
  label: {
    background: "#ffffff22",
    padding: "8px 16px",
    borderRadius: 20,
    fontSize: 13,
  },
  searchBox: {
    maxWidth: 600,
    margin: "30px auto 0",
  },
  search: {
    width: "100%",
    padding: 16,
    borderRadius: 12,
    border: "none",
    outline: "none",
    fontSize: 15,
    boxSizing: "border-box",
  },
  content: {
    width: "88%",
    maxWidth: 1100,
    margin: "40px auto",
  },
  filters: {
    display: "flex",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 18,
  },
  filterButton: {
    padding: "10px 17px",
    borderRadius: 25,
    border: "1px solid #dce4ee",
    background: "white",
    color: "#40536b",
    cursor: "pointer",
  },
  activeFilter: {
    background: "#1764b0",
    color: "white",
    borderColor: "#1764b0",
  },
  resultsHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 45,
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))",
    gap: 20,
    marginTop: 20,
  },
  card: {
    background: "white",
    borderRadius: 16,
    padding: 22,
    border: "1px solid #e9edf3",
    boxShadow: "0 5px 18px #00000008",
  },
  cardIcon: {
    fontSize: 32,
    marginBottom: 12,
  },
  resourceType: {
    color: "#1764b0",
    fontSize: 12,
    fontWeight: 700,
  },
  description: {
    color: "#718096",
    lineHeight: 1.8,
    fontSize: 14,
  },
  details: {
    display: "flex",
    flexWrap: "wrap",
    gap: 7,
    margin: "15px 0",
    fontSize: 12,
  },
  download: {
    display: "block",
    textAlign: "center",
    background: "#1764b0",
    color: "white",
    textDecoration: "none",
    padding: 12,
    borderRadius: 9,
    marginTop: 15,
  },
  message: {
    textAlign: "center",
    padding: 40,
  },
  empty: {
    background: "white",
    textAlign: "center",
    padding: 40,
    marginTop: 20,
    borderRadius: 16,
    color: "#718096",
  },
  footer: {
    background: "white",
    textAlign: "center",
    padding: 30,
    color: "#718096",
    lineHeight: 1.8,
  },
};
