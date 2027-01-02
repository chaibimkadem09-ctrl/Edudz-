import Link from "next/link";

const sections = [
  {
    number: "01",
    icon: "🎓",
    title: "الدروس النموذجية",
    subtitle: "من التحضير إلى تقديم الدرس",
    description:
      "نماذج عملية تساعدك على بناء درس متكامل وفق المقاربة بالكفاءات.",
    searchTerm: "درس",
    items: [
      "تحضير الدرس النموذجي",
      "مراحل تقديم الدرس",
      "الوضعية الانطلاقية",
      "التقويم الختامي",
    ],
  },
  {
    number: "02",
    icon: "📚",
    title: "المذكرات التربوية",
    subtitle: "تنظيم العمل البيداغوجي",
    description:
      "مذكرات تربوية منظمة تساعدك على التخطيط الجيد للعملية التعليمية.",
    searchTerm: "مذكرة",
    items: [
      "مذكرات يومية",
      "مذكرات أسبوعية",
      "مذكرات حسب الكفاءات",
      "نماذج قابلة للتعديل",
    ],
  },
  {
    number: "03",
    icon: "📊",
    title: "عرض حال لحل واجب",
    subtitle: "الاستعداد للمناقشة أمام اللجنة",
    description:
      "تعرف على كيفية تقديم عملك وتحليل خطوات الإنجاز بطريقة منظمة.",
    searchTerm: "عرض حال",
    items: [
      "تقديم العمل",
      "الأهداف التعليمية",
      "خطوات الحل",
      "النتائج والملاحظات",
    ],
  },
  {
    number: "04",
    icon: "✅",
    title: "التصحيح وسلم التنقيط",
    subtitle: "التقييم وفق معايير واضحة",
    description:
      "نماذج تصحيح مفصلة وشبكات تقييم تساعد على ضبط معايير التنقيط.",
    searchTerm: "تصحيح",
    items: [
      "الحل النموذجي",
      "توزيع النقاط",
      "معايير التقييم",
      "شبكات التصحيح",
    ],
  },
  {
    number: "05",
    icon: "⚠️",
    title: "الأخطاء الشائعة",
    subtitle: "التشخيص والمعالجة",
    description:
      "التعرف على صعوبات التعلم والأخطاء المتكررة وطرق معالجتها.",
    searchTerm: "أخطاء",
    items: [
      "تشخيص الأخطاء",
      "مصادر التعثر",
      "استراتيجيات المعالجة",
      "أنشطة الدعم",
    ],
  },
  {
    number: "06",
    icon: "📁",
    title: "ملف الترسيم",
    subtitle: "تنظيم الوثائق المهنية",
    description:
      "مساعدتك على تنظيم ملفك المهني ومتابعة الوثائق المطلوبة.",
    searchTerm: "ترسيم",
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
    <main dir="rtl" className="min-h-screen bg-[#f8f8f3] text-[#203b31]">

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#e8e5d9] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">

          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#123e32] text-xl font-bold text-[#d8b675]">
              E
            </div>

            <div>
              <div className="text-2xl font-black tracking-wide text-[#123e32]">
                EduDz
              </div>
              <div className="text-[10px] text-[#9a7945]">
                رفيق الأستاذ من التحضير إلى التقييم
              </div>
            </div>
          </Link>

          <Link
            href="/dashboard"
            className="rounded-xl border border-[#d9c59d] px-4 py-2.5 text-sm font-bold text-[#174638] transition hover:bg-[#f7f1e5]"
          >
            لوحة التحكم ←
          </Link>

        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-[#123e32] px-5 py-16 text-center text-white md:py-24">

        <div
          className="pointer-events-none absolute inset-0 opacity-[0.09]"
          style={{
            backgroundImage:
              "repeating-linear-gradient(45deg,transparent,transparent 18px,#d8b675 19px,transparent 20px),repeating-linear-gradient(-45deg,transparent,transparent 18px,#d8b675 19px,transparent 20px)",
          }}
        />

        <div className="relative mx-auto max-w-4xl">

          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl border border-[#d8b675]/50 bg-white/10 text-5xl shadow-xl">
            🎓
          </div>

          <span className="inline-block rounded-full border border-[#d8b675]/50 bg-[#d8b675]/10 px-5 py-2 text-sm text-[#e8cf9f]">
            فضاء الأستاذ المتربص والمتعاقد
          </span>

          <h1 className="mt-7 text-4xl font-black leading-tight md:text-6xl">
            فضاء الترسيم
          </h1>

          <div className="mx-auto mt-5 h-1 w-24 rounded-full bg-[#d8b675]" />

          <p className="mx-auto mt-7 max-w-2xl text-base leading-9 text-white/80 md:text-lg">
            رفيقك المهني للاستعداد الجيد للترسيم،
            من تحضير الدروس وتنظيم الوثائق إلى تقديم الأعمال
            ومناقشتها أمام اللجنة.
          </p>

          <div className="mt-12 grid grid-cols-3 gap-3 md:gap-8">

            {[
              ["01", "التحضير"],
              ["02", "التطبيق"],
              ["03", "التقييم"],
            ].map(([number, label]) => (
              <div
                key={number}
                className="rounded-2xl border border-white/15 bg-white/[0.07] p-4"
              >
                <div className="text-3xl font-black text-[#d8b675]">
                  {number}
                </div>
                <div className="mt-2 text-sm text-white/80">
                  {label}
                </div>
              </div>
            ))}

          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8">

        <div className="mb-10 text-center">

          <span className="text-sm font-bold text-[#a17b42]">
            بوابتك نحو التميز المهني
          </span>

          <h2 className="mt-3 text-3xl font-black text-[#123e32] md:text-4xl">
            اكتشف خدمات فضاء الترسيم
          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-8 text-[#718078] md:text-base">
            ستجد هنا المحاور الأساسية التي تساعدك على تنظيم
            عملك والاستعداد لمختلف مراحل الترسيم.
          </p>

        </div>

        {/* Cards */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">

          {sections.map((section) => (

            <article
              key={section.number}
              className="group flex flex-col rounded-3xl border border-[#e8e3d7] bg-white p-6 shadow-[0_5px_25px_rgba(18,62,50,0.04)] transition duration-300 hover:-translate-y-1 hover:border-[#c9aa70] hover:shadow-[0_15px_35px_rgba(18,62,50,0.10)]"
            >

              <div className="flex items-center justify-between">

                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#edf3ee] text-3xl transition group-hover:bg-[#f6efdf]">
                  {section.icon}
                </div>

                <span className="text-3xl font-black text-[#e9e1d2]">
                  {section.number}
                </span>

              </div>

              <h3 className="mt-6 text-xl font-black text-[#174638]">
                {section.title}
              </h3>

              <p className="mt-2 text-sm font-bold text-[#b08b50]">
                {section.subtitle}
              </p>

              <p className="mt-4 min-h-[72px] text-sm leading-7 text-[#748078]">
                {section.description}
              </p>

              <div className="my-5 h-px bg-[#eeeae1]" />

              <p className="mb-3 text-sm font-bold text-[#345648]">
                يتضمن هذا المحور:
              </p>

              <ul className="space-y-3">

                {section.items.map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-3 text-sm text-[#64736a]"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#edf4ed] text-xs font-bold text-[#267454]">
                      ✓
                    </span>

                    {item}
                  </li>
                ))}

              </ul>

              {/* Section Details */}
              <details className="mt-6 border-t border-[#eeeae1] pt-4">

                <summary className="cursor-pointer list-none rounded-xl bg-[#123e32] px-4 py-3 text-center text-sm font-bold text-white transition hover:bg-[#205746]">
                  استعراض محاور القسم
                  <span className="mr-2 text-[#e3c58e]">＋</span>
                </summary>

                <div className="mt-4 rounded-xl bg-[#f7f7f1] p-4">

                  <p className="text-sm leading-7 text-[#53665b]">
                    {section.description}
                  </p>

                  <ul className="mt-3 space-y-2">
                    {section.items.map((item) => (
                      <li
                        key={item}
                        className="text-sm text-[#53665b]"
                      >
                        • {item}
                      </li>
                    ))}
                  </ul>

                </div>

              </details>

              <Link
                href={`/studio/editor?t=${section.number}`}
                className="mt-4 block rounded-xl bg-[#123e32] px-4 py-3 text-center text-sm font-bold text-white transition hover:bg-[#1d5947]"
              >
                المحرر: قوالب وتوليد ذكي ←
              </Link>

              {/* Link to Resource Library */}
              <Link
                href={`/resources?q=${encodeURIComponent(section.searchTerm)}`}
                className="mt-4 block rounded-xl border border-[#c9aa70] bg-[#f7f3e9] px-4 py-3 text-center text-sm font-bold text-[#174638] transition hover:bg-[#123e32] hover:text-white"
              >
                استعراض الموارد والمراجع ←
              </Link>

            </article>

          ))}

        </div>

        {/* Advice */}
        <section className="relative mt-14 overflow-hidden rounded-3xl border border-[#e3d5b8] bg-[#f4efe3] p-7 md:p-10">

          <div className="absolute -left-8 -top-8 text-9xl text-[#c8ad7b]/10">
            ✦
          </div>

          <div className="relative flex flex-col gap-5 md:flex-row md:items-center">

            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#123e32] text-3xl">
              💡
            </div>

            <div>
              <h3 className="text-xl font-black text-[#123e32]">
                نصيحة EduDz
              </h3>

              <p className="mt-3 text-sm leading-8 text-[#657268] md:text-base">
                التميز في الترسيم لا يعتمد على الوثائق فقط،
                بل على جودة التحضير، ووضوح الأهداف،
                والتحكم في المحتوى، والقدرة على تقييم التعلمات
                ومعالجة الصعوبات.
              </p>
            </div>

          </div>

        </section>

        {/* Back */}
        <div className="mt-12 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-[#c9aa70] px-7 py-3 font-bold text-[#174638] transition hover:bg-[#f1eadb]"
          >
            العودة إلى الصفحة الرئيسية
            <span>←</span>
          </Link>
        </div>

      </section>

      {/* Footer */}
      <footer className="border-t border-[#d9cdb6] bg-[#10382e] px-5 py-10 text-center text-white">

        <div className="text-3xl font-black text-[#e1c38b]">
          EduDz
        </div>

        <p className="mt-3 text-sm text-white/75">
          رفيق الأستاذ من التحضير إلى التقييم
        </p>

        <div className="mx-auto my-5 h-px max-w-xs bg-white/15" />

        <small className="text-xs text-white/50">
          جميع الحقوق محفوظة © 2026 EduDz
        </small>

      </footer>

    </main>
  );
}
