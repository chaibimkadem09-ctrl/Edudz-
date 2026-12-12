"use client";

import { useState } from "react";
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

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    const cleanEmail = email.trim().toLowerCase();

    if (password.length < 8) {
      setMessage("كلمة المرور يجب أن تحتوي على 8 أحرف على الأقل.");
      return;
    }

    if (mode === "signup" && !name.trim()) {
      setMessage("يرجى إدخال الاسم الكامل.");
      return;
    }

    setLoading(true);

    try {
      if (mode === "signup") {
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

  return (
    <main
      dir="rtl"
      className="flex min-h-screen items-center justify-center bg-[#f3f6f1] px-4 py-10"
    >
      <section className="w-full max-w-md rounded-3xl border border-emerald-100 bg-white p-7 shadow-xl sm:p-9">

        <a
          href="/"
          className="text-sm font-bold text-emerald-800 hover:text-emerald-600"
        >
          ← العودة إلى EduDz
        </a>

        <div className="mb-8 mt-8 text-center">
          <h1 className="text-4xl font-black text-emerald-950">
            Edu<span className="text-amber-600">Dz</span>
          </h1>

          <h2 className="mt-5 text-2xl font-bold text-emerald-950">
            {mode === "login"
              ? "مرحباً بعودتك"
              : "إنشاء حساب أستاذ"}
          </h2>

          <p className="mt-3 text-sm text-slate-500">
            رفيق الأستاذ من التحضير إلى التقييم
          </p>
        </div>

        <div className="mb-7 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setMessage("");
            }}
            className={`rounded-lg py-3 font-bold transition ${
              mode === "login"
                ? "bg-emerald-800 text-white shadow"
                : "text-slate-600"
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
            className={`rounded-lg py-3 font-bold transition ${
              mode === "signup"
                ? "bg-emerald-800 text-white shadow"
                : "text-slate-600"
            }`}
          >
            حساب جديد
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">

          {mode === "signup" && (
            <div>
              <label className="mb-2 block text-sm font-bold">
                الاسم الكامل
              </label>

              <input
                required
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="أدخل اسمك الكامل"
                className="w-full rounded-xl border border-slate-200 p-4 outline-none transition focus:border-emerald-700"
              />
            </div>
          )}

          <div>
            <label className="mb-2 block text-sm font-bold">
              البريد الإلكتروني
            </label>

            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="example@email.com"
              className="w-full rounded-xl border border-slate-200 p-4 outline-none transition focus:border-emerald-700"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold">
              كلمة المرور
            </label>

            <input
              required
              minLength={8}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="8 أحرف على الأقل"
              className="w-full rounded-xl border border-slate-200 p-4 outline-none transition focus:border-emerald-700"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-emerald-900 py-4 font-bold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading
              ? "يرجى الانتظار..."
              : mode === "login"
              ? "الدخول إلى فضاء الأستاذ"
              : "إنشاء حسابي"}
          </button>
        </form>

        {message && (
          <div
            role="status"
            className="mt-5 rounded-xl border border-emerald-100 bg-emerald-50 p-4 text-center text-sm leading-7 text-emerald-900"
          >
            {message}
          </div>
        )}

        <div className="mt-8 border-t pt-5 text-center text-xs text-slate-400">
          EduDz © جميع الحقوق محفوظة
        </div>
      </section>
    </main>
  );
      }
