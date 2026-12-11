"use client";

import { useState } from "react";
import { supabase } from "../../../lib/supabase";

export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");

    if (password.length < 8) {
      setMessage("كلمة المرور يجب أن تحتوي على 8 أحرف على الأقل.");
      return;
    }

    setLoading(true);

    try {
      if (mode === "signup") {
        if (!name.trim()) {
          setMessage("يرجى إدخال الاسم الكامل.");
          setLoading(false);
          return;
        }

        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: name.trim(),
            },
          },
        });

        if (error) throw error;

        if (data.session) {
          setMessage("تم إنشاء الحساب بنجاح!");
        } else {
          setMessage("تم التسجيل. تحقق من بريدك الإلكتروني لتأكيد الحساب.");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;

        window.location.href = "/";
      }
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "حدث خطأ، يرجى المحاولة مجدداً."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main dir="rtl" style={{
      minHeight: "100vh",
      background: "#f5f7f1",
      display: "grid",
      placeItems: "center",
      padding: 20,
      fontFamily: "Cairo, Arial, sans-serif"
    }}>
      <section style={{
        width: "100%",
        maxWidth: 440,
        background: "#fff",
        padding: 30,
        borderRadius: 18,
        boxShadow: "0 15px 45px #123e3215"
      }}>
        <a href="/" style={{
          color: "#1d5947",
          textDecoration: "none",
          fontWeight: "bold"
        }}>
          ← العودة إلى EduDz
        </a>

        <h1 style={{
          color: "#123e32",
          textAlign: "center",
          marginTop: 28,
          fontSize: 30
        }}>
          Edu<span style={{color: "#c69b54"}}>Dz</span>
        </h1>

        <h2 style={{
          color: "#123e32",
          textAlign: "center",
          fontSize: 21
        }}>
          {mode === "signup" ? "إنشاء حساب أستاذ" : "مرحباً بعودتك"}
        </h2>

        <p style={{
          textAlign: "center",
          color: "#66766e",
          fontSize: 13
        }}>
          رفيق الأستاذ من التحضير إلى التقييم
        </p>

        <div style={{
          display: "flex",
          gap: 10,
          margin: "25px 0"
        }}>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setMessage("");
            }}
            style={tabStyle(mode === "signup")}
          >
            حساب جديد
          </button>

          <button
            type="button"
            onClick={() => {
              setMode("login");
              setMessage("");
            }}
            style={tabStyle(mode === "login")}
          >
            تسجيل الدخول
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {mode === "signup" && (
            <input
              required
              type="text"
              placeholder="الاسم الكامل"
              value={name}
              onChange={e => setName(e.target.value)}
              style={inputStyle}
            />
          )}

          <input
            required
            type="email"
            placeholder="البريد الإلكتروني"
            value={email}
            onChange={e => setEmail(e.target.value)}
            style={inputStyle}
          />

          <input
            required
            type="password"
            placeholder="كلمة المرور (8 أحرف على الأقل)"
            value={password}
            onChange={e => setPassword(e.target.value)}
            style={inputStyle}
          />

          <button
            type="submit"
            disabled={loading}
            style={{
              ...buttonStyle,
              opacity: loading ? 0.6 : 1
            }}
          >
            {loading
              ? "يرجى الانتظار..."
              : mode === "signup"
              ? "إنشاء الحساب"
              : "الدخول إلى حسابي"}
          </button>
        </form>

        {message && (
          <p style={{
            marginTop: 18,
            padding: 12,
            borderRadius: 8,
            background: "#edf3ed",
            color: "#1d5947",
            fontSize: 13,
            lineHeight: 1.8
          }}>
            {message}
          </p>
        )}

        <p style={{
          textAlign: "center",
          color: "#87958c",
          fontSize: 11,
          marginTop: 25
        }}>
          EduDz © جميع الحقوق محفوظة
        </p>
      </section>
    </main>
  );
}

const inputStyle = {
  width: "100%",
  padding: 14,
  marginBottom: 14,
  border: "1px solid #dce4dc",
  borderRadius: 9,
  fontSize: 14,
  outline: "none",
  boxSizing: "border-box" as const,
  direction: "rtl" as const
};

const buttonStyle = {
  width: "100%",
  padding: 14,
  border: "none",
  borderRadius: 9,
  background: "#123e32",
  color: "#fff",
  fontSize: 15,
  fontWeight: "bold" as const,
  cursor: "pointer"
};

function tabStyle(active: boolean) {
  return {
    flex: 1,
    padding: 12,
    border: "1px solid #dce4dc",
    borderRadius: 8,
    background: active ? "#123e32" : "#fff",
    color: active ? "#fff" : "#123e32",
    cursor: "pointer",
    fontWeight: "bold" as const
  };
}
