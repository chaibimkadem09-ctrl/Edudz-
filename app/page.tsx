import Link from "next/link";

const phases = [
  {
    number: "01",
    icon: "🌱",
    title: "التحضيري",
    description: "موارد وأنشطة تعليمية مناسبة لمرحلة التحضير.",
    href: "/resources",
  },
  {
    number: "02",
    icon: "📚",
    title: "الابتدائي",
    description: "دروس ومذكرات وتمارين لجميع مستويات الابتدائي.",
    href: "/resources",
  },
  {
    number: "03",
    icon: "🎓",
    title: "المتوسط",
    description: "موارد تعليمية واختبارات وفق البرامج الرسمية.",
    href: "/resources",
  },
  {
    number: "04",
    icon: "🏛️",
    title: "الثانوي",
    description: "مراجع ودروس ومواضيع لمختلف الشعب والمستويات.",
    href: "/resources",
  },
];

const resources = [
  {
    icon: "📖",
    tag: "المراجع والدروس",
    title: "الدروس التعليمية",
    description: "دروس منظمة ومراجع تساعد الأستاذ في التحضير.",
    href: "/resources",
  },
  {
    icon: "📝",
    tag: "التحضير",
    title: "المذكرات التربوية",
    description: "نماذج مذكرات ووسائل التحضير البيداغوجي.",
    href: "/resources",
  },
  {
    icon: "📊",
    tag: "التقييم",
    title: "الاختبارات والمواضيع",
    description: "مواضيع وتمارين ونماذج للتقييم والتقويم.",
    href: "/resources",
  },
  {
    icon: "✅",
    tag: "التصحيح",
    title: "الحلول وسلم التنقيط",
    description: "حلول مفصلة ونماذج تصحيح تساعد في التقييم.",
    href: "/resources",
  },
];

export default function Home() {
  return (
    <main className="edudz" dir="rtl">

      {/* الشريط العلوي */}
      <div className="topline">
        <span>المنصة التربوية الجزائرية</span>
        <span>EduDz | رفيق الأستاذ من التحضير إلى التقييم</span>
      </div>

      {/* رأس الصفحة */}
      <header className="site-header">

        <Link href="/" className="brand">
          <span className="brand-mark">E</span>
          <span>
            <b>Edu<span>Dz</span></b>
            <small>رفيق الأستاذ من التحضير إلى التقييم</small>
          </span>
        </Link>

        <nav className="main-nav">
          <Link href="/">الرئيسية</Link>
          <Link href="/resources">المكتبة التربوية</Link>
          <Link href="/ai">الذكاء الاصطناعي</Link>
          <Link href="/registration">فضاء الترسيم</Link>
          <Link href="/dashboard">فضاء الأستاذ</Link>
        </nav>

        <Link href="/login" className="login-link">
          تسجيل الدخول <span>←</span>
        </Link>

      </header>

      {/* الواجهة الرئيسية */}
      <section className="hero">

        <div className="hero-copy">

          <div className="eyebrow">
            <span className="eyebrow-dot"></span>
            المنصة التربوية الجزائرية
          </div>

          <h1>
            المعرفة تبدأ
            <br />
            من <em>هنا</em>...
          </h1>

          <p>
            EduDz فضاء تربوي يجمع الأستاذ الجزائري بمصادر المعرفة
            والموارد التعليمية والأدوات الذكية، ويساعده في التحضير
            والتدريس والتقييم وتطوير أدائه المهني.
          </p>

          <div className="hero-actions">

            <Link href="/register" className="btn btn-primary">
              ابدأ رحلتك معنا <span>←</span>
            </Link>

            <Link href="/resources" className="btn btn-ghost">
              اكتشف المكتبة <span>↗</span>
            </Link>

          </div>

          <div className="hero-note">
            <span>✦</span>
            فضاء يجمع الموارد والخدمات التربوية في مكان واحد.
          </div>

        </div>

        {/* العنصر البصري */}
        <div className="hero-art">

          <div className="art-tile tile-one">
            التحضير والتخطيط <b>✦</b>
          </div>

          <div className="art-card">

            <div className="art-card-top">
              <span>EduDz</span>
              <span className="live-dot">● فضاء الأستاذ</span>
            </div>

            <div className="art-symbol">✒</div>

            <div className="art-card-title">
              رفيق الأستاذ
            </div>

            <div className="art-lines">
              <i></i>
              <i></i>
              <i></i>
            </div>

            <div className="art-card-bottom">
              <span>المعرفة</span>
              <span>التعليم</span>
            </div>

          </div>

          <div className="art-tile tile-two">
            الذكاء الاصطناعي <b>✦</b>
          </div>

          <div className="art-stamp">E</div>

        </div>

      </section>

      {/* مميزات المنصة */}
      <section className="trust-strip">

        <div>
          <b>04</b>
          <span>أطوار تعليمية</span>
        </div>

        <div>
          <b>📚</b>
          <span>موارد تربوية</span>
        </div>

        <div>
          <b>🤖</b>
          <span>أدوات ذكية</span>
        </div>

        <div>
          <b>🎓</b>
          <span>فضاء الترسيم</span>
        </div>

      </section>

      {/* الأطوار التعليمية */}
      <section className="section phases-section">

        <div className="section-heading">

          <div>
            <span className="kicker">المسار التعليمي</span>
            <h2>جميع <em>الأطوار التعليمية</em></h2>
          </div>

          <p>
            موارد وخدمات تربوية تغطي مختلف مراحل التعليم
            في الجزائر.
          </p>

        </div>

        <div className="phase-grid">

          {phases.map((phase) => (
            <Link
              href={phase.href}
              key={phase.number}
              className="phase-card"
            >

              <div className="phase-card-head">
                <span>{phase.number}</span>
                <span className="phase-icon">{phase.icon}</span>
              </div>

              <h3>{phase.title}</h3>

              <p>{phase.description}</p>

              <span className="card-arrow">
                اكتشف الموارد <b>←</b>
              </span>

            </Link>
          ))}

        </div>

      </section>

      {/* المكتبة التربوية */}
      <section className="library-section">

        <div className="section">

          <div className="section-heading">

            <div>
              <span className="kicker">المعرفة في متناولك</span>
              <h2>المكتبة <em>التربوية</em></h2>
            </div>

            <p>
              فضاء مخصص للموارد التعليمية والمراجع والمذكرات
              والاختبارات.
            </p>

          </div>

          <div className="resource-grid">

            {resources.map((resource) => (
              <Link
                href={resource.href}
                key={resource.title}
                className="resource-card"
              >

                <div className="resource-top">
                  <span className="resource-icon">
                    {resource.icon}
                  </span>

                  <span className="resource-tag">
                    {resource.tag}
                  </span>
                </div>

                <h3>{resource.title}</h3>

                <p>{resource.description}</p>

                <span className="resource-link">
                  تصفح الموارد <b>←</b>
                </span>

              </Link>
            ))}

          </div>

        </div>

      </section>

      {/* الذكاء الاصطناعي */}
      <section className="section ai-section">

        <div className="ai-copy">

          <span className="kicker light-kicker">
            EduDz Intelligence
          </span>

          <h2>
            الذكاء الاصطناعي
            <br />
            في خدمة <em>الأستاذ</em>
          </h2>

          <p>
            أدوات ذكية تساعد على البحث عن الموارد التعليمية
            وإعداد الدروس والاختبارات والتمارين والحلول
            والوثائق التربوية.
          </p>

          <Link href="/ai" className="btn btn-light">
            اكتشف المساعد الذكي <span>←</span>
          </Link>

        </div>

        <div className="ai-panel">

          <div className="ai-panel-head">
            <span>المساعد التربوي الذكي</span>
            <span className="ai-status">EduDz AI</span>
          </div>

          <div className="ai-question">
            ماذا تريد أن تنجز اليوم؟
          </div>

          <div className="ai-option">
            <span>✦</span>
            تحضير درس
            <b>←</b>
          </div>

          <div className="ai-option">
            <span>✦</span>
            إنشاء اختبار
            <b>←</b>
          </div>

          <div className="ai-option">
            <span>✦</span>
            إعداد تمارين
            <b>←</b>
          </div>

          <div className="ai-option">
            <span>✦</span>
            حل موضوع وسلم التنقيط
            <b>←</b>
          </div>

          <div className="ai-foot">
            مساعد ذكي لدعم الأعمال والتحضيرات التربوية.
          </div>

        </div>

      </section>

      {/* فضاء الترسيم */}
      <section className="section tenure-section">

        <div className="tenure-icon">🎓</div>

        <div>
          <span className="kicker">المسار المهني</span>

          <h2>فضاء الترسيم</h2>

          <p>
            موارد ونماذج وتوجيهات تساعد الأساتذة المتربصين
            والمتعاقدين في التحضير لمرحلة الترسيم.
          </p>
        </div>

        <Link href="/registration" className="btn btn-outline">
          اكتشف الفضاء <span>←</span>
        </Link>

      </section>

      {/* إنشاء الحساب */}
      <section className="account-cta">

        <div>
          <span className="kicker light-kicker">
            مرحباً بك في EduDz
          </span>

          <h2>اجعل رحلتك التعليمية أكثر تنظيماً</h2>

          <p>
            انضم إلى فضاء يجمع المعرفة والموارد والأدوات التربوية.
          </p>
        </div>

        <Link href="/register" className="btn btn-light">
          إنشاء حساب جديد <span>←</span>
        </Link>

      </section>

      {/* تذييل الموقع */}
      <footer className="footer">

        <Link href="/" className="brand footer-brand">
          <span className="brand-mark">E</span>

          <span>
            <b>Edu<span>Dz</span></b>
            <small>رفيق الأستاذ من التحضير إلى التقييم</small>
          </span>
        </Link>

        <span>
          منصة تربوية جزائرية لخدمة الأستاذ والتعليم.
        </span>

        <span>
          © {new Date().getFullYear()} EduDz
        </span>

      </footer>

    </main>
  );
      }
