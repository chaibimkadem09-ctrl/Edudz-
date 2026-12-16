"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

export default function LoginPage() {
  const router = useRouter();

  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("mode") === "signup") {
      setMode("signup");
    }
  }, []);

  const isSignup = mode === "signup";

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    const cleanEmail = email.trim().toLowerCase();

    if (password.length < 8) {
      setMessage("كلمة المرور يجب أن تحتوي على 8 أحرف على الأقل.");
      return;
    }

    if (isSignup && !name.trim()) {
      setMessage("يرجى إدخال الاسم الكامل.");
      return;
    }

    setLoading(true);

    try {
      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              full_name: name.trim(),
            },
          },
        });

        if (error) throw error;

        if (data.session) {
          setMessage("تم إنشاء حسابك بنجاح. جارٍ تحويلك...");
          router.replace("/dashboard");
          router.refresh();
        } else {
          setMessage(
            "تم إنشاء الحساب. يرجى تأكيد بريدك الإلكتروني ثم تسجيل الدخول."
          );
          setMode("login");
        }
      } else {
        const { data, error } =
          await supabase.auth.signInWithPassword({
            email: cleanEmail,
            password,
          });

        if (error) throw error;

        if (!data.session) {
          throw new Error("تعذر إنشاء جلسة الدخول.");
        }

        setMessage("تم تسجيل الدخول بنجاح.");
        router.replace("/dashboard");
        router.refresh();
      }
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "حدث خطأ. يرجى المحاولة مجدداً."
      );
    } finally {
      setLoading(false);
    }
  }

  const accent = isSignup ? "teal" : "blue";

  return (
    <main
      dir="rtl"
      className={`relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10 ${
        isSignup
          ? "bg-[#e8f5f3]"
          : "bg-[#edf2fa]"
      }`}
      style={{
        backgroundImage: isSignup
          ? "radial-gradient(circle at 10% 15%, #b8e5dc 0, transparent 32%), radial-gradient(circle at 90% 85%, #c7e9e1 0, transparent 30%)"
          : "radial-gradient(circle at 10% 15%, #c9d9f3 0, transparent 32%), radial-gradient(circle at 90% 85%, #d8e3f5 0, transparent 30%)",
      }}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.13]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(45deg, transparent, transparent 18px, #0f766e 19px, transparent 20px)",
        }}
      />

      <section
        className={`relative z-10 w-full max-w-md overflow-hidden rounded-[2rem] border bg-white shadow-2xl ${
          isSignup ? "border-teal-100" : "border-blue-100"
        }`}
      >
        <div
          className={`h-2 w-full ${
            isSignup
              ? "bg-gradient-to-l from-teal-700 via-teal-400 to-amber-400"
              : "bg-gradient-to-l from-blue-900 via-blue-600 to-sky-400"
          }`}
        />

        <div className="p-7 sm:p-9">
          <a
            href="/"
            className={`text-sm font-bold ${
              isSignup
                ? "text-teal-800 hover:text-teal-600"
                : "text-blue-800 hover:text-blue-600"
            }`}
          >
            ← العودة إلى EduDz
          </a>

          <div className="mb-8 mt-8 text-center">
            <div
              className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl text-3xl shadow-inner ${
                isSignup
                  ? "bg-teal-50 text-teal-800"
                  : "bg-blue-50 text-blue-800"
              }`}
            >
              {isSignup ? "✦" : "◆"}
            </div>

            <h1 className="text-4xl font-black tracking-tight text-slate-900">
              Edu<span className="text-amber-600">Dz</span>
            </h1>

            <h2
              className={`mt-5 text-2xl font-black ${
                isSignup ? "text-teal-950" : "text-blue-950"
              }`}
            >
              {isSignup ? "انضم إلى أسرة EduDz" : "مرحباً بعودتك"}
            </h2>

            <p className="mt-3 text-sm leading-7 text-slate-500">
              {isSignup
                ? "ابدأ رحلتك المهنية في فضاء يجمع المعرفة والإبداع."
                : "رفيق الأستاذ من التحضير إلى التقييم"}
            </p>
          </div>

          <div className="mb-7 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setMessage("");
              }}
              className={`rounded-lg py-3 text-sm font-bold transition ${
                !isSignup
                  ? "bg-blue-800 text-white shadow"
                  : "text-slate-600 hover:bg-white"
              }`}
            >
              تسجيل الدخول
            </button>

            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setMessage("");
              }}
              className={`rounded-lg py-3 text-sm font-bold transition ${
                isSignup
                  ? "bg-teal-700 text-white shadow"
                  : "text-slate-600 hover:bg-white"
              }`}
            >
              حساب جديد
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {isSignup && (
              <div>
                <label className="mb-2 block text-sm font-bold text-slate-700">
                  الاسم الكامل
                </label>
                <input
                  required
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="أدخل اسمك الكامل"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-4 text-slate-800 outline-none transition focus:border-teal-600 focus:bg-white focus:ring-4 focus:ring-teal-50"
                />
              </div>
            )}

            <div>
              <label className="mb-2 block text-sm font-bold text-slate-700">
                البريد الإلكتروني
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@email.com"
                className={`w-full rounded-xl border border-slate-200 bg-slate-50 p-4 text-slate-800 outline-none transition focus:bg-white focus:ring-4 ${
                  isSignup
                    ? "focus:border-teal-600 focus:ring-teal-50"
                    : "focus:border-blue-600 focus:ring-blue-50"
                }`}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-slate-700">
                كلمة المرور
              </label>
              <input
                required
                minLength={8}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="8 أحرف على الأقل"
                className={`w-full rounded-xl border border-slate-200 bg-slate-50 p-4 text-slate-800 outline-none transition focus:bg-white focus:ring-4 ${
                  isSignup
                    ? "focus:border-teal-600 focus:ring-teal-50"
                    : "focus:border-blue-600 focus:ring-blue-50"
                }`}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full rounded-xl py-4 font-black text-white shadow-lg transition disabled:cursor-not-allowed disabled:opacity-50 ${
                isSignup
                  ? "bg-teal-800 shadow-teal-900/15 hover:bg-teal-700"
                  : "bg-blue-900 shadow-blue-900/15 hover:bg-blue-800"
              }`}
            >
              {loading
                ? "يرجى الانتظار..."
                : isSignup
                ? "إنشاء حسابي"
                : "الدخول إلى فضاء الأستاذ"}
            </button>
          </form>

          {message && (
            <div
              role="status"
              className="mt-5 rounded-xl border border-teal-100 bg-teal-50 p-4 text-center text-sm leading-7 text-teal-900"
            >
              {message}
            </div>
          )}

          <div className="mt-8 border-t border-slate-100 pt-5 text-center text-xs text-slate-400">
            EduDz © جميع الحقوق محفوظة
            <p className="mt-2">من المعرفة إلى الإبداع</p>
          </div>
        </div>
      </section>
    </main>
  );
                }
