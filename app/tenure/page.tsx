"use client";

import Link from "next/link";

const sections = [
  {
    icon: "🎓",
    title: "الدروس النموذجية",
    description: "نماذج دروس جاهزة ومنظمة حسب الأطوار والمواد التعليمية.",
    items: [
      "تحضير الدرس النموذجي",
      "مراحل تقديم الدرس",
      "الوضعية الانطلاقية",
      "التقويم الختامي",
    ],
  },
  {
    icon: "📝",
    title: "المذكرات التربوية",
    description: "مذكرات منظمة تساعد الأستاذ على التحضير والتقديم.",
    items: [
      "مذكرات يومية",
      "مذكرات أسبوعية",
      "مذكرات حسب الكفاءات",
      "نماذج قابلة للتعديل",
    ],
  },
  {
    icon: "📊",
    title: "عرض حال لحل واجب",
    description: "نماذج احترافية لعرض الأعمال والواجبات أمام لجنة الترسيم.",
    items: [
      "تقديم العمل",
      "الأهداف التعليمية",
      "خطوات الحل",
      "النتائج والملاحظات",
    ],
  },
  {
    icon: "✅",
    title: "التصحيح وسلم التنقيط",
    description: "تصحيحات مفصلة وفق منهجية التقييم المعتمدة.",
    items: [
      "الحل النموذجي",
      "توزيع النقاط",
      "معايير التقييم",
      "شبكات التصحيح",
    ],
  },
  {
    icon: "⚠️",
    title: "الأخطاء الشائعة",
    description: "التعرف على الصعوبات التي يواجهها التلاميذ وكيفية معالجتها.",
    items: [
      "تشخيص الأخطاء",
      "مصادر التعثر",
      "استراتيجيات المعالجة",
      "أنشطة الدعم",
    ],
  },
  {
    icon: "📁",
    title: "ملف الترسيم",
    description: "تنظيم الوثائق المهنية الضرورية للاستعداد للترسيم.",
    items: [
      "الوثائق المهنية",
      "التقارير والنماذج",
      "التنظيم والمتابعة",
      "قائمة مراجعة الملف",
    ],
  },
];

export default function TenurePage() {
  return (
    <main dir="rtl" style={styles.page}>
      <header style={styles.header}>
        <Link href="/" style={styles.logo}>
          EduDz
        </Link>

        <Link href="/dashboard" style={styles.back}>
          ← لوحة التحكم
        </Link>
      </header>

      <section style={styles.hero}>
        <div style={styles.heroIcon}>🎓</div>

        <span style={styles.badge}>
          فضاء الأستاذ المتربص والمتعاقد
        </span>

        <h1>فضاء الترسيم</h1>

        <p>
          رفيقك المهني للاستعداد الجيد للترسيم،
          من تحضير الدروس إلى تقديم الأعمال أمام اللجنة.
        </p>

        <div style={styles.heroStats}>
          <div>
            <strong>01</strong>
            <span>التحضير</span>
          </div>

          <div>
            <strong>02</strong>
            <span>التطبيق</span>
          </div>

          <div>
            <strong>03</strong>
            <span>التقييم</span>
          </div>
        </div>
      </section>

      <section style={styles.content}>
        <div style={styles.intro}>
          <h2>ماذا يوفر لك هذا الفضاء؟</h2>
          <p>
            مجموعة من الأدوات والموارد المهنية المصممة
            لمرافقة الأستاذ خلال مرحلة الترسيم.
          </p>
        </div>

        <div style={styles.grid}>
          {sections.map((section, index) => (
            <article key={index} style={styles.card}>
              <div style={styles.cardIcon}>
                {section.icon}
              </div>

              <h3>{section.title}</h3>

              <p style={styles.description}>
                {section.description}
              </p>

              <div style={styles.items}>
                {section.items.map((item, i) => (
                  <div key={i} style={styles.item}>
                    <span style={styles.check}>✓</span>
                    {item}
                  </div>
                ))}
              </div>

              <button
                style={styles.button}
                onClick={() =>
                  alert("سيتم تفعيل هذا القسم وربطه بموارده في المرحلة القادمة.")
                }
              >
                استكشاف القسم ←
              </button>
            </article>
          ))}
        </div>

        <section style={styles.tip}>
          <div style={{ fontSize: 35 }}>💡</div>

          <div>
            <h3>نصيحة EduDz</h3>
            <p>
              التميز في الترسيم لا يعتمد على الوثائق فقط،
              بل على جودة التحضير، وضوح الأهداف،
              التحكم في المحتوى، والقدرة على تقييم التعلمات ومعالجة الصعوبات.
            </p>
          </div>
        </section>
      </section>

      <footer style={styles.footer}>
        <h2>EduDz</h2>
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
    background: "linear-gradient(125deg,#103b68,#1764b0,#3190c8)",
    color: "white",
    textAlign: "center",
    padding: "55px 20px",
  },

  heroIcon: {
    fontSize: 55,
    marginBottom: 15,
  },

  badge: {
    display: "inline-block",
    padding: "9px 18px",
    background: "#ffffff20",
    borderRadius: 30,
    fontSize: 13,
  },

  heroStats: {
    display: "flex",
    justifyContent: "center",
    gap: 45,
    marginTop: 35,
    flexWrap: "wrap",
  },

  content: {
    width: "90%",
    maxWidth: 1150,
    margin: "45px auto",
  },

  intro: {
    textAlign: "center",
    marginBottom: 35,
    lineHeight: 1.8,
  },

  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit,minmax(270px,1fr))",
    gap: 22,
  },

  card: {
    background: "white",
    padding: 24,
    borderRadius: 17,
    border: "1px solid #e7edf4",
    boxShadow: "0 5px 20px #00000008",
  },

  cardIcon: {
    fontSize: 35,
    marginBottom: 15,
  },

  description: {
    color: "#718096",
    fontSize: 14,
    lineHeight: 1.8,
    minHeight: 50,
  },

  items: {
    marginTop: 18,
    borderTop: "1px solid #edf0f5",
    paddingTop: 12,
  },

  item: {
    display: "flex",
    gap: 10,
    alignItems: "center",
    padding: "7px 0",
    fontSize: 14,
    color: "#40536b",
  },

  check: {
    color: "#15966a",
    fontWeight: 800,
  },

  button: {
    width: "100%",
    padding: 13,
    marginTop: 20,
    background: "#1764b0",
    color: "white",
    border: "none",
    borderRadius: 9,
    fontWeight: 700,
    cursor: "pointer",
  },

  tip: {
    display: "flex",
    gap: 20,
    alignItems: "center",
    background: "#eaf3fc",
    padding: 25,
    borderRadius: 15,
    marginTop: 40,
    lineHeight: 1.8,
  },

  footer: {
    background: "white",
    textAlign: "center",
    padding: 30,
    color: "#718096",
    lineHeight: 1.8,
  },
};
