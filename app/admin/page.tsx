"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

export default function AdminPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [resources, setResources] = useState<any[]>([]);
  const [message, setMessage] = useState("");

  const [form, setForm] = useState({
    title: "",
    description: "",
    stage: "",
    level: "",
    subject: "",
    resource_type: "",
    source_url: "",
    file_url: "",
    is_published: false,
  });

  useEffect(() => {
    checkAdmin();
  }, []);

  async function checkAdmin() {
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      router.push("/login");
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "admin") {
      router.push("/dashboard");
      return;
    }

    await loadResources();
    setLoading(false);
  }

  async function loadResources() {
    const { data } = await supabase
      .from("resources")
      .select("*")
      .order("created_at", { ascending: false });

    setResources(data || []);
  }

  async function addResource(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");

    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return;

    const { error } = await supabase
      .from("resources")
      .insert({
        ...form,
        created_by: user.id,
      });

    if (error) {
      setMessage("حدث خطأ: " + error.message);
      return;
    }

    setMessage("تمت إضافة المورد بنجاح.");
    setForm({
      title: "",
      description: "",
      stage: "",
      level: "",
      subject: "",
      resource_type: "",
      source_url: "",
      file_url: "",
      is_published: false,
    });

    await loadResources();
  }

  async function togglePublish(id: string, published: boolean) {
    const { error } = await supabase
      .from("resources")
      .update({ is_published: !published })
      .eq("id", id);

    if (error) {
      setMessage("تعذر تحديث حالة النشر.");
      return;
    }

    await loadResources();
  }

  async function deleteResource(id: string) {
    if (!confirm("هل تريد حذف هذا المورد؟")) return;

    const { error } = await supabase
      .from("resources")
      .delete()
      .eq("id", id);

    if (error) {
      setMessage("تعذر حذف المورد.");
      return;
    }

    setMessage("تم حذف المورد.");
    await loadResources();
  }

  if (loading) {
    return <main dir="rtl" className="p-8">جارٍ التحقق من الصلاحيات...</main>;
  }

  return (
    <main dir="rtl" className="min-h-screen bg-gray-100 p-4 md:p-8">
      <div className="mx-auto max-w-5xl">

        <h1 className="mb-2 text-3xl font-bold text-blue-900">
          لوحة إدارة EduDz
        </h1>

        <p className="mb-8 text-gray-600">
          إدارة المكتبة التربوية وإضافة الموارد ونشرها.
        </p>

        <section className="mb-10 rounded-xl bg-white p-5 shadow">
          <h2 className="mb-5 text-xl font-bold">
            إضافة مورد جديد
          </h2>

          <form onSubmit={addResource} className="grid gap-4">

            <input required placeholder="عنوان المورد"
              className="rounded-lg border p-3"
              value={form.title}
              onChange={e => setForm({...form, title:e.target.value})}
            />

            <textarea placeholder="وصف المورد"
              className="rounded-lg border p-3"
              value={form.description}
              onChange={e => setForm({...form, description:e.target.value})}
            />

            <input placeholder="الطور التعليمي"
              className="rounded-lg border p-3"
              value={form.stage}
              onChange={e => setForm({...form, stage:e.target.value})}
            />

            <input placeholder="المستوى"
              className="rounded-lg border p-3"
              value={form.level}
              onChange={e => setForm({...form, level:e.target.value})}
            />

            <input placeholder="المادة"
              className="rounded-lg border p-3"
              value={form.subject}
              onChange={e => setForm({...form, subject:e.target.value})}
            />

            <input placeholder="نوع المورد: مذكرة، اختبار، درس..."
              className="rounded-lg border p-3"
              value={form.resource_type}
              onChange={e => setForm({...form, resource_type:e.target.value})}
            />

            <input placeholder="رابط المصدر (اختياري)"
              className="rounded-lg border p-3"
              value={form.source_url}
              onChange={e => setForm({...form, source_url:e.target.value})}
            />

            <input placeholder="رابط تحميل الملف (اختياري)"
              className="rounded-lg border p-3"
              value={form.file_url}
              onChange={e => setForm({...form, file_url:e.target.value})}
            />

            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.is_published}
                onChange={e => setForm({...form, is_published:e.target.checked})}
              />
              نشر المورد مباشرة
            </label>

            <button className="rounded-lg bg-blue-800 p-3 font-bold text-white">
              إضافة المورد
            </button>

          </form>

    {
