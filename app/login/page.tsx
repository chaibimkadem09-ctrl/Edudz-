"use client";

import { useEffect, useState, type FormEvent } from "react";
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

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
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

  return (
    <main
      dir="rtl"
      className="relative min-h-screen overflow-hidden bg-[#f5f2e9] text-[#183c32]"
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.08]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(45deg, #b28a43 0px, #b28a43 1px, transparent 1px, transparent 28px), repeating-linear-gradient(-45deg, #b28a43 0px, #b28a43 1px, transparent 1px, transparent 28px)",
          backgroundSize: "42px 42px",
        }}
      />

      <header className="relative z-10 flex items-center justify-between border-b border-[#d9d0bd] bg-[#f5f2e9]/90 px-5 py-5 sm:px-12">
        <a href="/" className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#174638] text-2xl font-black text-[#d8b56b] shadow-lg">
            E
          </span>

          <span>
            <b className="block text-2xl font-black tracking-tight text-[#174638]">
              Edu<span className="text-[#b28a43]">Dz</span>
            </b>

            <small className="text-xs text-[#68776e]">
              رفيق الأستاذ من التحضير إلى التقييم
            </small>
          </span>
        </a>

        <a
          href="/"
          className="text-sm font-bold text-[#174638] transition hover:text-[#b28a43]"
        >
          الرئيسية ←
        </a>
      </header>

      <div className="relative z-10 mx-auto grid min-h-[calc(100vh-82px)] max-w-7xl items-center gap-12 px-5 py-12 lg:grid-cols-2 lg:px-12">
        <section className="relative hidden min-h-[570px] flex-col justify-center overflow-hidden rounded-[2rem] bg-[#174638] p-12 text-white shadow-2xl lg:flex">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.12]"
            style={{
              backgroundImage:
                "repeating-linear-gradient(45deg, #d8b56b 0px, #d8b56b 1px, transparent 1px, transparent 32px), repeating-linear-gradient(-45deg, #d8b56b 0px, #d8b56b 1px, transparent 1px, transparent 32px)",
              backgroundSize: "48px 48px",
            }}
          />

          <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full border border-[#d8b56b]/30" />
          <div className="absolute -left-12 -top-12 h-56 w-56 rounded-full border border-[#d8b56b]/30" />

          <div className="relative">
            <span className="mb-8 inline-flex items-center gap-3 rounded-full border border-[#d8b56b]/40 px-5 py-2 text-sm text-[#e5cb91]">
              <span className="h-2 w-2 rounded-full bg-[#d8b56b]" />
              المنصة التربوية الجزائرية
            </span>

            <h1 className="mb-7 text-5xl font-black leading-[1.5]">
              {isSignup ? (
                <>
                  رحلتك المهنية
                  <br />
                  تبدأ <span className="text-[#d8b56b]">من هنا...</span>
                </>
              ) : (
                <>
                  المعرفة تجمعنا
                  <br />
                  و<span className="text-[#d8b56b]">EduDz</span> يرافقك
                </>
              )}
            </h1>

            <p className="max-w-lg text-lg leading-9 text-white/75">
              فضاء تربوي يجمع الأستاذ الجزائري بمصادر المعرفة
              والموارد التعليمية والأدوات الذكية، ويساعده في
              التحضير والتدريس والتقييم وتطوير أدائه المهني.
            </p>

            <div className="mt-12 grid grid-cols-3 gap-4 border-t border-white/15 pt-8">
              <div>
                <span className="mb-2 block text-2xl">📚</span>
                <b className="block text-sm">المكتبة التربوية</b>
                <small className="text-xs text-white/55">
                  مصادر وموارد
                </small>
              </div>

              <div>
                <span className="mb-2 block text-2xl">✒</span>
                <b className="block text-sm">فضاء الأستاذ</b>
                <small className="text-xs text-white/55">
                  تحضير وتقييم
                </small>
              </div>

              <div>
                <span className="mb-2 block text-2xl">✦</span>
                <b className="block text-sm">المساعد الذكي</b>
                <small className="text-xs text-white/55">
                  أدوات مبتكرة
                </small>
              </div>
            </div>
          </div>

          <div className="absolute bottom-7 left-10 text-6xl font-black text-[#d8b56b]/20">
            E
          </div>
        </section>

        <section className="mx-auto w-full max-w-lg">
          <div className="mb-8 text-center lg:text-right">
            <span className="mb-4 inline-block text-sm font-bold tracking-widest text-[#ad8540]">
              {isSignup ? "غرفة الانطلاق" : "غرفة الأستاذ"}
            </span>

            <h2 className="text-3xl font-black leading-relaxed text-[#174638] sm:text-4xl">
              {isSignup ? "انضم إلى EduDz" : "مرحباً بعودتك"}
            </h2>

            <p className="mt-2 leading-7 text-[#778078]">
              {isSignup
                ? "أنشئ حسابك واكتشف فضاءً صُمم لخدمة الأستاذ."
                : "سجّل دخولك لمتابعة رحلتك داخل المنصة."}
            </p>
          </div>

          <div className="rounded-[1.8rem] border border-[#e3dac8] bg-white p-6 shadow-[0_20px_60px_rgba(23,70,56,0.10)] sm:p-9">
            <div className="mb-8 grid grid-cols-2 gap-2 rounded-xl bg-[#f2f0e9] p-1.5">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setMessage("");
                }}
                className={`rounded-lg py-3 text-sm font-bold transition ${
                  !isSignup
                    ? "bg-[#174638] text-white shadow-md"
                    : "text-[#68776e] hover:bg-white"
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
                    ? "bg-[#174638] text-white shadow-md"
                    : "text-[#68776e] hover:bg-white"
                }`}
              >
                حساب جديد
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {isSignup && (
                <div>
                  <label className="mb-2 block text-sm font-bold text-[#345447]">
                    الاسم الكامل
                  </label>

                  <input
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="أدخل اسمك الكامل"
                    className="w-full rounded-xl border border-[#e5e1d7] bg-[#faf9f5] px-4 py-4 text-[#183c32] outline-none transition placeholder:text-[#aaa99f] focus:border-[#b28a43] focus:bg-white focus:ring-4 focus:ring-[#b28a43]/10"
                  />
                </div>
              )}

              <div>
                <label className="mb-2 block text-sm font-bold text-[#345447]">
                  البريد الإلكتروني
                </label>

                <input
                  required
                  type="email"
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="example@email.com"
                  className="w-full rounded-xl border border-[#e5e1d7] bg-[#faf9f5] px-4 py-4 text-left text-[#183c32] outline-none transition placeholder:text-[#aaa99f] focus:border-[#b28a43] focus:bg-white focus:ring-4 focus:ring-[#b28a43]/10"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-[#345447]">
                  كلمة المرور
                </label>

                <input
                  required
                  minLength={8}
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="8 أحرف على الأقل"
                  className="w-full rounded-xl border border-[#e5e1d7] bg-[#faf9f5] px-4 py-4 text-[#183c32] outline-none transition placeholder:text-[#aaa99f] focus:border-[#b28a43] focus:bg-white focus:ring-4 focus:ring-[#b28a43]/10"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="group flex w-full items-center justify-center gap-3 rounded-xl bg-[#174638] py-4 font-black text-white shadow-lg shadow-[#174638]/15 transition hover:bg-[#205b48] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading
                  ? "يرجى الانتظار..."
                  : isSignup
                    ? "إنشاء حسابي"
                    : "الدخول إلى فضاء الأستاذ"}

                <span className="text-[#d8b56b] transition group-hover:-translate-x-1">
                  ←
                </span>
              </button>
            </form>

            {!isSignup && (
              <a
                href="/reset-password"
                className="mt-4 block text-center text-sm font-bold text-[#174638] underline"
              >
                نسيت كلمة المرور؟
              </a>
            )}

            {message && (
              <div
                role="status"
                className="mt-5 rounded-xl border border-[#d8e6d9] bg-[#f0f7ef] p-4 text-center text-sm leading-7 text-[#28533d]"
              >
                {message}
              </div>
            )}

            <div className="mt-8 flex items-center justify-center gap-3 text-xs text-[#a09d91]">
              <span className="h-px flex-1 bg-[#e9e5db]" />
              <span>EduDz · المعرفة تبدأ من هنا</span>
              <span className="h-px flex-1 bg-[#e9e5db]" />
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-[#8c9187]">
            منصة تربوية جزائرية لخدمة الأستاذ والتعليم
            <br />
            © EduDz جميع الحقوق محفوظة
          </p>
        </section>
      </div>
    </main>
  );
}
