const phases = [
  { n: "01", title: "التحضيري", desc: "أنشطة وموارد تأسيسية تساعد المربي على بناء التعلمات الأولى.", icon: "🌱" },
  { n: "02", title: "الابتدائي", desc: "مذكرات ودروس وتمارين وتقويمات لجميع السنوات والمواد.", icon: "📘" },
  { n: "03", title: "المتوسط", desc: "موارد منظمة حسب السنة والمادة والمنهاج الجزائري.", icon: "📚" },
  { n: "04", title: "الثانوي", desc: "دروس معمقة وسلاسل وتمارين ومواضيع تحضيرية للامتحانات.", icon: "🎓" },
];

const resources = [
  { title: "مذكرات الدروس", desc: "حضّر دروسك باستعمال نماذج منظمة وقابلة للتعديل.", icon: "📝", tag: "التحضير" },
  { title: "الاختبارات والتمارين", desc: "مواضيع وفروض واختبارات مع حلول وسلالم تنقيط.", icon: "📄", tag: "التقييم" },
  { title: "المراجع والوثائق", desc: "فضاء لتجميع الوثائق التربوية والمصادر المفيدة.", icon: "🗂️", tag: "المكتبة" },
  { title: "فضاء الترسيم", desc: "نماذج دروس وتقارير ومحاضر وأدوات للتحضير للترسيم.", icon: "🏅", tag: "المسار المهني" },
];

const tools = [
  "إعداد جذاذة أو مذكرة درس",
  "إنشاء اختبار حسب المستوى والمادة",
  "اقتراح تمارين متدرجة مع الحلول",
  "تحسين صياغة وثيقة تربوية",
];

export default function Home() {
  return (
    <main dir="rtl" className="edudz">
      <div className="topline">
        <span>منصة تربوية جزائرية</span>
        <span>رفيق الأستاذ من التحضير إلى التقييم</span>
      </div>

      <header className="site-header">
        <a className="brand" href="#" aria-label="EduDz الصفحة الرئيسية">
          <span className="brand-mark">E</span>
          <span>
            <b>Edu<span>Dz</span></b>
            <small>رفيق الأستاذ</small>
          </span>
        </a>

        <nav className="main-nav">
          <a href="#phases">الأطوار التعليمية</a>
          <a href="#library">مكتبة الأستاذ</a>
          <a href="#ai">المساعد الذكي</a>
          <a href="#tenure">فضاء الترسيم</a>
        </nav>

        <a className="login-link" href="#account">
          فضاء الأستاذ <span>↗</span>
        </a>
      </header>

      <section className="hero">
        <div className="hero-pattern" aria-hidden="true" />

        <div className="hero-copy">
          <div className="eyebrow">
            <span className="eyebrow-dot" />
            منصتك التربوية في مكان واحد
          </div>

          <h1>
            كل ما يحتاجه الأستاذ،
            <br />
            <em>من التحضير إلى التقييم.</em>
          </h1>

          <p>
            موارد تربوية منظمة، أدوات ذكية، وفضاء مهني يرافق الأستاذ الجزائري في مختلف مراحل عمله.
          </p>

          <div className="hero-actions">
            <a className="btn btn-primary" href="#phases">
              اكتشف فضاءات المنصة <span>←</span>
            </a>
            <a className="btn btn-ghost" href="#library">
              تصفح المكتبة
            </a>
          </div>

          <div className="hero-note">
            <span>✦</span>
            لكل الأطوار التعليمية · محتوى باللغة العربية · تصميم ملائم للهاتف
          </div>
        </div>

        <div className="hero-art" aria-label="بطاقة تعليمية توضيحية">
          <div className="art-tile tile-one">
            بناء التعلمات <b>01</b>
          </div>

          <div className="art-card">
            <div className="art-card-top">
              <span>EduDz</span>
              <span className="live-dot">● متجدد</span>
            </div>

            <div className="art-symbol">✳</div>

            <div className="art-card-title">مساحة عمل الأستاذ</div>

            <div className="art-lines">
              <i />
              <i />
              <i />
            </div>

            <div className="art-card-bottom">
              <span>تحضير</span>
              <span>تقييم</span>
              <span>تطوير</span>
            </div>
          </div>

          <div className="art-tile tile-two">
            موارد موثوقة <b>✦</b>
          </div>

          <div className="art-stamp">DZ</div>
        </div>
      </section>

      <section className="trust-strip">
        <div><b>04</b><span>أطوار تعليمية</span></div>
        <div><b>∞</b><span>موارد قابلة للإثراء</span></div>
        <div><b>AI</b><span>مساعدة ذكية للأستاذ</span></div>
        <div><b>24/7</b><span>فضاء رقمي متاح</span></div>
      </section>

      <section className="section phases-section" id="phases">
        <div className="section-heading">
          <div>
            <span className="kicker">فضاءات حسب الطور</span>
            <h2>ابدأ من <em>طورك التعليمي</em></h2>
          </div>

          <p>
            اختر الطور للوصول إلى الموارد التي تناسب احتياجاتك التعليمية.
          </p>
        </div>

        <div className="phase-grid">
          {phases.map((p) => (
            <a className="phase-card" href="#library" key={p.n}>
              <div className="phase-card-head">
                <span>{p.n}</span>
                <span className="phase-icon">{p.icon}</span>
              </div>

              <h3>{p.title}</h3>
              <p>{p.desc}</p>

              <span className="card-arrow">
                استكشف الموارد <b>←</b>
              </span>
            </a>
          ))}
        </div>
      </section>

      <section className="library-section" id="library">
        <div className="section">
          <div className="section-heading">
            <div>
              <span className="kicker">مكتبة الأستاذ</span>
              <h2>مواردك التربوية <em>بترتيب أوضح</em></h2>
            </div>

            <p>
              مساحة تجمع أدوات التحضير والتقويم والوثائق المهنية في واجهة واحدة.
            </p>
          </div>

          <div className="resource-grid">
            {resources.map((r, i) => (
              <a
                className="resource-card"
                href={i === 3 ? "#tenure" : "#account"}
                key={r.title}
              >
                <div className="resource-top">
                  <span className="resource-icon">{r.icon}</span>
                  <span className="resource-tag">{r.tag}</span>
                </div>

                <h3>{r.title}</h3>
                <p>{r.desc}</p>

                <span className="resource-link">
                  الدخول إلى الفضاء <b>←</b>
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="ai-section section" id="ai">
        <div className="ai-copy">
          <span className="kicker light-kicker">
            تقنيات في خدمة الأستاذ
          </span>

          <h2>
            مساعد ذكي،
            <br />
            <em>والقرار دائماً لك.</em>
          </h2>

          <p>
            نطمح إلى توظيف الذكاء الاصطناعي لتسهيل إعداد الموارد وتكييفها،
            مع إبقاء المراجعة التربوية النهائية بيد الأستاذ.
          </p>

          <a className="btn btn-light" href="#account">
            اكتشف أدوات المساعدة <span>←</span>
          </a>
        </div>

        <div className="ai-panel">
          <div className="ai-panel-head">
            <span>✦ مساعد EduDz</span>
            <span className="ai-status">قريباً</span>
          </div>

          <div className="ai-question">
            ما الذي تريد إنجازه اليوم؟
          </div>

          {tools.map((t, i) => (
            <div className="ai-option" key={t}>
              <span>0{i + 1}</span>
              {t}
              <b>↗</b>
            </div>
          ))}

          <div className="ai-foot">
            أدوات مقترحة — تخضع النتائج للمراجعة والتعديل من طرف الأستاذ.
          </div>
        </div>
      </section>

      <section className="tenure-section section" id="tenure">
        <div className="tenure-icon">✧</div>

        <div>
          <span className="kicker">مرافقة المسار المهني</span>
          <h2>فضاء الترسيم</h2>
          <p>
            تحضير منظم للدروس النموذجية والوثائق المهنية،
            مع أمثلة عملية تساعد الأستاذ على تقديم عمل واضح ومتقن.
          </p>
        </div>

        <a className="btn btn-outline" href="#account">
          اكتشف الفضاء <span>←</span>
        </a>
      </section>

      <section className="account-cta" id="account">
        <div>
          <span className="kicker light-kicker">
            قريباً — فضاء الحسابات
          </span>

          <h2>مساحة واحدة لتنظيم عملك التربوي.</h2>

          <p>
            سيتم تفعيل الحسابات والحفظ الشخصي والاشتراكات
            بعد استكمال ربط قاعدة البيانات.
          </p>
        </div>

        <a className="btn btn-light" href="mailto:contact@edudz.dz">
          تواصل معنا <span>←</span>
        </a>
      </section>

      <footer className="footer">
        <a className="brand footer-brand" href="#">
          <span className="brand-mark">E</span>
          <span>
            <b>Edu<span>Dz</span></b>
            <small>رفيق الأستاذ من التحضير إلى التقييم</small>
          </span>
        </a>

        <span>منصة تربوية جزائرية قيد التطوير</span>
        <span>© EduDz</span>
      </footer>
    </main>
  );
}
