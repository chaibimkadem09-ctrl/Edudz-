"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Source = {
  id: string;
  name: string;
  url: string;
  platform: string;
  description?: string;
  source_type?: string;
  is_enabled: boolean;
  check_frequency?: string;
  created_at?: string;
};

export default function ScoutAdminPage() {
  const [sources, setSources] = useState<Source[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [form, setForm] = useState({
    name: "",
    url: "",
    platform: "website",
    description: "",
    source_type: "website",
    requires_permission: false,
    check_frequency: "daily",
  });

  async function getToken() {
    const { data, error } = await supabase.auth.getSession();

    if (error || !data.session) {
      throw new Error("يرجى تسجيل الدخول أولاً");
    }

    return data.session.access_token;
  }

  async function loadSources() {
    try {
      setLoading(true);

      const token = await getToken();

      const response = await fetch("/api/scout/sources", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "تعذر تحميل المصادر");
      }

      setSources(result.sources || []);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "حدث خطأ"
      );
    } finally {
      setLoading(false);
    }
  }

  async function addSource(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    try {
      setSaving(true);
      setMessage("");

      const token = await getToken();

      const response = await fetch("/api/scout/sources", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "تعذرت إضافة المصدر");
      }

      setMessage("تمت إضافة المصدر بنجاح");

      setForm({
        name: "",
        url: "",
        platform: "website",
        description: "",
        source_type: "website",
        requires_permission: false,
        check_frequency: "daily",
      });

      await loadSources();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "حدث خطأ"
      );
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    loadSources();
  }, []);

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-slate-950 px-4 py-8 text-white"
    >
      <div className="mx-auto max-w-5xl">

        <Link
          href="/admin"
          className="mb-6 inline-block text-sm text-cyan-400 hover:underline"
        >
          ← العودة إلى لوحة الإدارة
        </Link>

        <header className="mb-8 rounded-2xl border border-cyan-900 bg-slate-900 p-6">
          <div className="mb-2 text-3xl">🔎</div>

          <h1 className="text-2xl font-bold text-cyan-300">
            EduDz Scout
          </h1>

          <p className="mt-2 text-slate-300">
            إدارة المصادر التعليمية واكتشاف الموارد الجديدة.
          </p>

          <div className="mt-4 inline-block rounded-lg bg-emerald-950 px-3 py-2 text-sm text-emerald-300">
            ● قاعدة البيانات متصلة
          </div>
        </header>

        {message && (
          <div className="mb-5 rounded-xl border border-cyan-800 bg-slate-900 p-4 text-sm">
            {message}
          </div>
        )}

        <section className="mb-8 rounded-2xl border border-slate-800 bg-slate-900 p-6">

          <h2 className="mb-5 text-xl font-bold">
            إضافة مصدر تعليمي جديد
          </h2>

          <form onSubmit={addSource} className="space-y-4">

            <div>
              <label className="mb-2 block text-sm">
                اسم المصدر
              </label>

              <input
                required
                value={form.name}
                onChange={(e) =>
                  setForm({ ...form, name: e.target.value })
                }
                placeholder="مثال: موقع وزارة التربية"
                className="w-full rounded-xl border border-slate-700 bg-slate-800 p-3 outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm">
                رابط المصدر
              </label>

              <input
                required
                type="url"
                value={form.url}
                onChange={(e) =>
                  setForm({ ...form, url: e.target.value })
                }
                placeholder="https://example.com"
                dir="ltr"
                className="w-full rounded-xl border border-slate-700 bg-slate-800 p-3 text-left outline-none focus:border-cyan-500"
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">

              <div>
                <label className="mb-2 block text-sm">
                  نوع المنصة
                </label>

                <select
                  value={form.platform}
                  onChange={(e) =>
                    setForm({ ...form, platform: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-800 p-3"
                >
                  <option value="website">موقع إلكتروني</option>
                  <option value="official">مصدر رسمي</option>
                  <option value="social">منصة اجتماعية</option>
                  <option value="database">قاعدة بيانات</option>
                  <option value="other">أخرى</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm">
                  وتيرة المتابعة
                </label>

                <select
                  value={form.check_frequency}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      check_frequency: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-800 p-3"
                >
                  <option value="daily">يوميًا</option>
                  <option value="weekly">أسبوعيًا</option>
                  <option value="monthly">شهريًا</option>
                </select>
              </div>

            </div>

            <div>
              <label className="mb-2 block text-sm">
                وصف المصدر
              </label>

              <textarea
                rows={3}
                value={form.description}
                onChange={(e) =>
                  setForm({
                    ...form,
                    description: e.target.value,
                  })
                }
                placeholder="اكتب وصفًا مختصرًا للمصدر..."
                className="w-full rounded-xl border border-slate-700 bg-slate-800 p-3 outline-none focus:border-cyan-500"
              />
            </div>

            <label className="flex items-center gap-3 text-sm">
              <input
                type="checkbox"
                checked={form.requires_permission}
                onChange={(e) =>
                  setForm({
                    ...form,
                    requires_permission: e.target.checked,
                  })
                }
                className="h-4 w-4"
              />
              يتطلب المصدر إذنًا أو ترخيصًا خاصًا
            </label>

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-cyan-600 p-3 font-bold transition hover:bg-cyan-500 disabled:opacity-50"
            >
              {saving ? "جارٍ الحفظ..." : "＋ إضافة المصدر"}
            </button>

          </form>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6">

          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-bold">
              مصادر البحث المسجلة
            </h2>

            <button
              onClick={loadSources}
              className="rounded-lg bg-slate-800 px-4 py-2 text-sm hover:bg-slate-700"
            >
              تحديث ↻
            </button>
          </div>

          {loading ? (
            <p className="py-8 text-center text-slate-400">
              جارٍ تحميل المصادر...
            </p>
          ) : sources.length === 0 ? (
            <p className="py-8 text-center text-slate-400">
              لا توجد مصادر مسجلة حتى الآن.
            </p>
          ) : (
            <div className="space-y-3">

              {sources.map((source) => (
                <article
                  key={source.id}
                  className="rounded-xl border border-slate-700 bg-slate-800 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">

                    <div>
                      <h3 className="font-bold text-cyan-300">
                        {source.name}
                      </h3>

                      <p className="mt-1 text-xs text-slate-400">
                        {source.platform}
                      </p>
                    </div>

                    <span className="rounded-lg bg-emerald-950 px-3 py-1 text-xs text-emerald-300">
                      {source.is_enabled ? "مفعّل" : "متوقف"}
                    </span>

                  </div>

                  <a
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 block break-all text-sm text-cyan-400 hover:underline"
                  >
                    {source.url}
                  </a>

                  {source.description && (
                    <p className="mt-2 text-sm text-slate-300">
                      {source.description}
                    </p>
                  )}

                  <p className="mt-3 text-xs text-slate-500">
                    وتيرة المتابعة: {source.check_frequency || "غير محددة"}
                  </p>
                </article>
              ))}

            </div>
          )}

        </section>

        <footer className="mt-8 text-center text-xs text-slate-500">
          EduDz Scout — رفيق الأستاذ من التحضير إلى التقييم
        </footer>

      </div>
    </main>
  );
        }
