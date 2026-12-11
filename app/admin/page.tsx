"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

type Resource = {
  id: string;
  title: string;
  description: string | null;
  stage: string | null;
  level: string | null;
  subject: string | null;
  resource_type: string | null;
  source_url: string | null;
  file_url: string | null;
  is_published: boolean;
};

const emptyForm = {
  title: "",
  description: "",
  stage: "",
  level: "",
  subject: "",
  resource_type: "",
  source_url: "",
  file_url: "",
  is_published: false,
};

export default function AdminPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [resources, setResources] = useState<Resource[]>([]);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    checkAdmin();
  }, []);

  async function checkAdmin() {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      router.replace("/login");
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profileError || profile?.role !== "admin") {
      router.replace("/dashboard");
      return;
    }

    await loadResources();
    setLoading(false);
  }

  async function loadResources() {
    const { data, error } = await supabase
      .from("resources")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setMessage("تعذر تحميل الموارد: " + error.message);
      return;
    }

    setResources((data || []) as Resource[]);
  }

  async function addResource(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setMessage("يرجى تسجيل الدخول مجدداً.");
      setSaving(false);
      return;
    }

    const { error } = await supabase.from("resources").insert({
      title: form.title,
      description: form.description,
      stage: form.stage,
      level: form.level,
      subject: form.subject,
      resource_type: form.resource_type,
      source_url: form.source_url || null,
      file_url: form.file_url || null,
      is_published: form.is_published,
      created_by: user.id,
    });

    if (error) {
      setMessage("حدث خطأ أثناء الإضافة: " + error.message);
      setSaving(false);
      return;
    }

    setMessage("تمت إضافة المورد بنجاح.");
    setForm(emptyForm);

    await loadResources();
    setSaving(false);
  }

  async function togglePublish(
    id: string,
    currentStatus: boolean
  ) {
    setMessage("");

    const { error } = await supabase
      .from("resources")
      .update({ is_published: !currentStatus })
      .eq("id", id);

    if (error) {
      setMessage("تعذر تغيير حالة النشر: " + error.message);
      return;
    }

    setMessage("تم تحديث حالة المورد.");
    await loadResources();
  }

  async function deleteResource(id: string) {
    const confirmed = window.confirm(
      "هل أنت متأكد من حذف هذا المورد؟"
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("resources")
      .delete()
      .eq("id", id);

    if (error) {
      setMessage("تعذر حذف المورد: " + error.message);
      return;
    }

    setMessage("تم حذف المورد بنجاح.");
    await loadResources();
  }

  if (loading) {
    return (
      <main dir="rtl" className="min-h-screen p-8 text-center">
        جارٍ التحقق من صلاحيات المدير...
      </main>
    );
  }

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-gray-100 px-4 py-8"
    >
      <div className="mx-auto max-w-5xl">

        <header className="mb-8">
          <h1 className="text-3xl font-bold text-blue-900">
            لوحة إدارة EduDz
          </h1>

          <p className="mt-2 text-gray-600">
            مرحباً بك في فضاء إدارة المنصة التربوية.
          </p>

          <button
            onClick={() => router.push("/dashboard")}
            className="mt-4 rounded-lg bg-gray-700 px-4 py-2 text-white"
          >
            العودة إلى لوحة الأستاذ
          </button>
        </header>

        {message && (
          <div className="mb-5 rounded-lg bg-blue-50 p-4 text-blue-900">
            {message}
          </div>
        )}

        <section className="mb-10 rounded-xl bg-white p-5 shadow">
          <h2 className="mb-5 text-xl font-bold text-blue-900">
            إضافة مورد تربوي جديد
          </h2>

          <form onSubmit={addResource} className="grid gap-4">

            <input
              required
              placeholder="عنوان المورد"
              className="rounded-lg border p-3"
              value={form.title}
              onChange={(e) =>
                setForm({ ...form, title: e.target.value })
              }
            />

            <textarea
              placeholder="وصف المورد"
              className="rounded-lg border p-3"
              rows={3}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />

            <input
              placeholder="الطور التعليمي"
              className="rounded-lg border p-3"
              value={form.stage}
              onChange={(e) =>
                setForm({ ...form, stage: e.target.value })
              }
            />

            <input
              placeholder="المستوى الدراسي"
              className="rounded-lg border p-3"
              value={form.level}
              onChange={(e) =>
                setForm({ ...form, level: e.target.value })
              }
            />

            <input
              placeholder="المادة التعليمية"
              className="rounded-lg border p-3"
              value={form.subject}
              onChange={(e) =>
                setForm({ ...form, subject: e.target.value })
              }
            />

            <input
              placeholder="نوع المورد: درس، مذكرة، اختبار..."
              className="rounded-lg border p-3"
              value={form.resource_type}
              onChange={(e) =>
                setForm({ ...form, resource_type: e.target.value })
              }
            />

            <input
              type="url"
              placeholder="رابط المصدر (اختياري)"
              className="rounded-lg border p-3"
              value={form.source_url}
              onChange={(e) =>
                setForm({ ...form, source_url: e.target.value })
              }
            />

            <input
              type="url"
              placeholder="رابط تحميل الملف (اختياري)"
              className="rounded-lg border p-3"
              value={form.file_url}
              onChange={(e) =>
                setForm({ ...form, file_url: e.target.value })
              }
            />

            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.is_published}
                onChange={(e) =>
                  setForm({
                    ...form,
                    is_published: e.target.checked,
                  })
                }
              />
              نشر المورد مباشرة
            </label>

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-800 p-3 font-bold text-white disabled:opacity-50"
            >
              {saving ? "جارٍ الحفظ..." : "إضافة المورد"}
            </button>

          </form>
        </section>

        <section className="rounded-xl bg-white p-5 shadow">
          <h2 className="mb-5 text-xl font-bold text-blue-900">
            مكتبة الموارد ({resources.length})
          </h2>

          {resources.length === 0 && (
            <p className="text-gray-500">
              لا توجد موارد مضافة حالياً.
            </p>
          )}

          <div className="space-y-4">
            {resources.map((resource) => (
              <article
                key={resource.id}
                className="rounded-lg border p-4"
              >
                <h3 className="font-bold text-gray-900">
                  {resource.title}
                </h3>

                <p className="my-2 text-sm text-gray-600">
                  {resource.stage} — {resource.level} —{" "}
                  {resource.subject}
                </p>

                <p className="mb-3 text-sm">
                  الحالة:{" "}
                  {resource.is_published ? "منشور" : "مسودة"}
                </p>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      togglePublish(
                        resource.id,
                        resource.is_published
                      )
                    }
                    className="rounded-lg bg-green-700 px-4 py-2 text-white"
                  >
                    {resource.is_published
                      ? "إلغاء النشر"
                      : "نشر المورد"}
                  </button>

                  <button
                    type="button"
                    onClick={() => deleteResource(resource.id)}
                    className="rounded-lg bg-red-700 px-4 py-2 text-white"
                  >
                    حذف المورد
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

      </div>
    </main>
  );
}
