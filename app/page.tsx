import Link from "next/link";

const services = [
  {
    icon: "📚",
    title: "المكتبة التربوية",
    description: "دروس ومذكرات واختبارات وموارد تعليمية لجميع الأطوار.",
    href: "/resources",
    color: "blue",
  },
  {
    icon: "🤖",
    title: "الذكاء الاصطناعي",
    description: "ابحث عن الموارد التعليمية وساعد في إعداد أعمالك التربوية.",
    href: "/ai",
    color: "purple",
  },
  {
    icon: "🎓",
    title: "فضاء الترسيم",
    description: "موارد ونماذج تساعد الأستاذ في التحضير للترسيم.",
    href: "/registration",
    color: "green",
  },
  {
    icon: "👨‍🏫",
    title: "فضاء الأستاذ",
    description: "إدارة حسابك والوصول إلى خدمات المنصة.",
    href: "/dashboard",
    color: "orange",
  },
];

export default function Home() {
  return (
    <main dir="rtl" className="min-h-screen bg-[#f5f7f5] text-slate-800">

      <header className="sticky top-0 z-50 border-b bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">

          <Link href="/" className="text-2xl font-black text-emerald-800">
            EduDz
          </Link>

          <nav className="hidden items-center gap-7 md:flex">
            <Link href="/" className="hover:text-emerald-700">الرئيسية</Link>
            <Link href="/resources" className="hover:text-emerald-700">المكتبة</Link>
            <Link href="/ai" className="hover:text-emerald-700">الذكاء الاصطناعي</Link>
            <Link href="/dashboard" className="hover:text-emerald-700">فضاء الأستاذ</Link>
          </nav>

          <Link
            href="/login"
            className="rounded-xl bg-emerald-700 px-5 py-2.5 font-bold text-white transition hover:bg-emerald-800"
          >
            تسجيل الدخول
          </Link>

        </div>
      </header>

      <section className="relative overflow-hidden bg-gradient-to-bl from-emerald-950 via-emerald-800 to-teal-700 px-5 py-24 text-white">

        <div className="pointer-events-none absolute inset-0 opacity-10"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
            backgroundSize: "24px 24px",
          }}
        />

        <div className="relative mx-auto max-w-5xl text-center">

          <span className="mb-6 inline-block rounded-full border border-white/30 px-5 py-2 text-sm">
            المنصة التربوية الجزائرية
          </span>

          <h1 className="mb-7 text-4xl font-black leading-tight md:text-6xl">
            EduDz
            <span className="mt-4 block text-2xl font-bold text-emerald-100 md:text-3xl">
              رفيق الأستاذ من التحضير إلى التقييم
            </span>
          </h1>

          <p className="mx-auto mb-10 max-w-3xl text-lg leading-9 text-emerald-50">
            فضاء تربوي متكامل يجمع الموارد التعليمية والأدوات الذكية
            والخدمات التي يحتاجها الأستاذ الجزائري في مسيرته المهنية.
          </p>

          <div className="flex flex-wrap justify-center gap-4">

            <Link
              href="/register"
              className="rounded-xl bg-white px-8 py-4 font-bold text-emerald-900 transition hover:bg-emerald-50"
            >
              أنشئ حسابك
            </Link>

            <Link
              href="/resources"
              className="rounded-xl border border-white/50 px-8 py-4 font-bold text-white transition hover:bg-white/10"
            >
              اكتشف المكتبة
            </Link>

          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20">

        <div className="mb-12 text-center">
          <h2 className="mb-4 text-3xl font-black text-emerald-950">
            خدمات EduDz
          </h2>

          <p className="text-slate-600">
            كل ما يحتاجه الأستاذ في مكان واحد.
          </p>
        </div>

        <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-4">

          {services.map((service) => (
            <Link
              key={service.title}
              href={service.href}
              className="group rounded-3xl border border-slate-100 bg-white p-7 shadow-sm transition duration-300 hover:-translate-y-2 hover:shadow-xl"
            >

              <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-4xl transition group-hover:bg-emerald-100">
                {service.icon}
              </div>

              <h3 className="mb-4 text-xl font-black text-emerald-950">
                {service.title}
              </h3>

              <p className="mb-6 leading-8 text-slate-600">
                {service.description}
              </p>

              <span className="font-bold text-emerald-700">
                اكتشف الخدمة ←
              </span>

            </Link>
          ))}

        </div>
      </section>

      <section className="bg-emerald-50 px-5 py-16">
        <div className="mx-auto max-w-5xl text-center">

          <h2 className="mb-5 text-3xl font-black text-emerald-950">
            جميع الأطوار التعليمية
          </h2>

          <p className="mb-8 leading-8 text-slate-600">
            موارد وخدمات موجهة لمختلف مراحل التعليم في الجزائر.
          </p>

          <div className="flex flex-wrap justify-center gap-3">
            {["التحضيري", "الابتدائي", "المتوسط", "الثانوي"].map((item) => (
              <span
                key={item}
                className="rounded-xl border border-emerald-200 bg-white px-6 py-3 font-bold text-emerald-800"
              >
                {item}
              </span>
            ))}
          </div>

        </div>
      </section>

      <footer className="bg-emerald-950 px-5 py-10 text-center text-white">

        <h2 className="mb-3 text-2xl font-black">EduDz</h2>

        <p className="mb-5 text-emerald-100">
          رفيق الأستاذ من التحضير إلى التقييم
        </p>

        <p className="text-sm text-emerald-200">
          © {new Date().getFullYear()} EduDz - جميع الحقوق محفوظة
        </p>

      </footer>

    </main>
  );
}
