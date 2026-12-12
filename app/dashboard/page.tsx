"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

type Profile = {
  full_name?: string;
  role?: string;
  stage?: string;
  subject?: string;
};

const services = [
  {
    icon: "🤖",
    title: "الذكاء الاصطناعي",
    description: "ابحث عن الموارد التعليمية واستفد من الأدوات الذكية.",
    href: "/ai",
  },
  {
    icon: "📚",
    title: "المكتبة التربوية",
    description: "اكتشف الدروس والمذكرات والاختبارات.",
    href: "/resources",
  },
  {
    icon: "🎓",
    title: "فضاء الترسيم",
    description: "نماذج وموارد للتحضير لملف الترسيم.",
    href: "/tenure",
  },
  {
    icon: "👤",
    title: "ملفي الشخصي",
    description: "اطلع على بيانات حسابك.",
    href: "/profile",
  },
];

export default function DashboardPage() {
  const router = useRouter();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          router.replace("/login");
          return;
        }

        const { data, error: profileError } = await supabase
          .from("profiles")
          .select("full_name, role, stage, subject")
          .eq("id", user.id)
          .maybeSingle();

        if (profileError) {
          throw profileError;
        }

        if (!active) return;

        setEmail(user.email || "");
        setProfile(data || {});
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "تعذر تحميل بيانات الحساب."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();

    return () => {
      active = false;
    };
  }, [router]);

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setError("تعذر تسجيل الخروج. حاول مجدداً.");
      return;
    }

    router.replace("/login");
    router.refresh();
  }

  if (loading) {
    return (
      <main
        dir="rtl"
        className="grid min-h-screen place-items-center bg-slate-50"
      >
        <p className="font-bold text-emerald-800">
          جارٍ تحميل فضاء الأستاذ...
        </p>
      </main>
    );
  }

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-[#f5f7f5] text-slate-800"
    >
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5">
          <Link
            href="/"
            className="text-2xl font-black text-emerald-900"
          >
            Edu<span className="text-amber-600">Dz</span>
          </Link>

          <button
            onClick={handleLogout}
            className="rounded-xl border border-red-200 px-4 py-2 font-bold text-red-700 hover:bg-red-50"
          >
            تسجيل الخروج
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-10">

        <section className="rounded-3xl bg-gradient-to-bl from-emerald-950 to-emerald-700 p-8 text-white shadow-lg">
          <p className="mb-3 text-emerald-200">
            رفيق الأستاذ من التحضير إلى التقييم
          </p>

          <h1 className="mb-4 text-3xl font-black">
            مرحباً {profile?.full_name || "بك في EduDz"}
          </h1>

          <p className="break-all text-emerald-100">
            {email}
          </p>

          <div className="mt-6 flex flex-wrap gap-3 text-sm">
            {profile?.stage && (
              <span className="rounded-full bg-white/15 px-4 py-2">
                الطور: {profile.stage}
              </span>
            )}

            {profile?.subject && (
              <span className="rounded-full bg-white/15 px-4 py-2">
                المادة: {profile.subject}
              </span>
            )}
          </div>
        </section>

        {error && (
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        <section className="py-12">
          <h2 className="mb-2 text-2xl font-black text-emerald-950">
            خدماتك التربوية
          </h2>

          <p className="mb-8 text-slate-500">
            اختر الخدمة التي تريد استخدامها.
          </p>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {services.map((service) => (
              <Link
                key={service.href}
                href={service.href}
                className="group rounded-2xl border border-slate-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="mb-5 text-4xl">
                  {service.icon}
                </div>

                <h3 className="mb-3 text-lg font-black text-emerald-950">
                  {service.title}
                </h3>

                <p className="mb-5 text-sm leading-7 text-slate-500">
                  {service.description}
                </p>

                <span className="font-bold text-emerald-700">
                  الدخول إلى الخدمة ←
                </span>
              </Link>
            ))}
          </div>
        </section>

        <footer className="border-t py-6 text-center text-sm text-slate-400">
          EduDz © جميع الحقوق محفوظة
        </footer>

      </div>
    </main>
  );
      }
