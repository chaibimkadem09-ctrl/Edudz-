"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

export default function ResetPasswordPage() {
  const [recovery, setRecovery] = useState(false);
  const [value, setValue] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // الرابط المرسل بالبريد يعيد المستخدم إلى هنا بجلسة استعادة
    if (window.location.hash.includes("type=recovery")) setRecovery(true);
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    const { error } = recovery
      ? await supabase.auth.updateUser({ password: value })
      : await supabase.auth.resetPasswordForEmail(value.trim(), {
          redirectTo: `${window.location.origin}/reset-password`,
        });
    setLoading(false);
    if (error) {
      setMessage("تعذر تنفيذ الطلب. حاول مجدداً بعد قليل أو اطلب رابطاً جديداً.");
    } else {
      setMessage(
        recovery
          ? "تم تغيير كلمة المرور بنجاح."
          : "إذا كان البريد مسجلاً فسيصلك رابط لاستعادة كلمة المرور."
      );
    }
  }

  return (
    <main dir="rtl" className="min-h-screen grid place-items-center p-5 bg-[#f6f7f1]">
      <form onSubmit={submit} className="w-full max-w-md space-y-4 rounded-3xl border-t-4 border-[#c69b54] bg-white p-8 shadow-xl">
        <h1 className="text-2xl font-black text-[#123e32]">
          {recovery ? "كلمة مرور جديدة" : "استعادة كلمة المرور"}
        </h1>
        <label className="block font-bold">
          {recovery ? "كلمة المرور الجديدة (8 أحرف على الأقل)" : "البريد الإلكتروني"}
          <input
            required
            key={recovery ? "password" : "email"}
            type={recovery ? "password" : "email"}
            minLength={recovery ? 8 : undefined}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="mt-2 w-full rounded-xl border border-slate-300 p-4 font-normal"
          />
        </label>
        <button disabled={loading} className="w-full rounded-xl bg-[#123e32] py-4 font-bold text-white disabled:opacity-50">
          {loading ? "يرجى الانتظار..." : recovery ? "حفظ" : "أرسل الرابط"}
        </button>
        {message && <p role="status" className="text-sm leading-7">{message}</p>}
        <Link href="/login" className="block text-center text-sm underline">العودة إلى تسجيل الدخول</Link>
      </form>
    </main>
  );
}
