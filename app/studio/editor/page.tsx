"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "../../../lib/supabase";

const STORE = "edudz_editor_html";

const head = (title: string) => `
<p style="text-align:center">الجمهورية الجزائرية الديمقراطية الشعبية<br>وزارة التربية الوطنية</p>
<table><tbody>
<tr><td>المؤسسة: ..........</td><td>الأستاذ(ة): ..........</td></tr>
<tr><td>المادة: ..........</td><td>المستوى: ..........</td></tr>
<tr><td>السنة الدراسية: ..........</td><td>المدة: ..........</td></tr>
</tbody></table>
<h1>${title}</h1>`;

const exam = (title: string) => `${head(title)}
<h2>التمرين الأول (.... نقاط)</h2><p>اكتب نص التمرين هنا.</p><ol><li>السؤال الأول</li><li>السؤال الثاني</li></ol>
<h2>التمرين الثاني (.... نقاط)</h2><p>اكتب نص التمرين هنا.</p><ol><li>السؤال الأول</li><li>السؤال الثاني</li></ol>
<h2>الوضعية الإدماجية (.... نقاط)</h2><p>السياق: ..........</p><p>التعليمة: ..........</p>
<p style="text-align:center">بالتوفيق</p>`;

const TEMPLATES: Record<string, string> = {
  "مذكرة درس": `${head("مذكرة تربوية")}
<p><b>الميدان:</b> ..........</p><p><b>المورد المعرفي:</b> ..........</p><p><b>الكفاءة المستهدفة:</b> ..........</p><p><b>الوسائل:</b> ..........</p>
<table><tbody><tr><th>المرحلة</th><th>نشاط الأستاذ</th><th>نشاط التلميذ</th><th>المدة</th></tr>
<tr><td>تهيئة</td><td></td><td></td><td></td></tr><tr><td>بناء التعلمات</td><td></td><td></td><td></td></tr><tr><td>استثمار</td><td></td><td></td><td></td></tr><tr><td>تقويم</td><td></td><td></td><td></td></tr></tbody></table>`,
  "فرض": exam("فرض محروس"),
  "اختبار": exam("اختبار الفصل ...."),
  "سلم تنقيط": `${head("الإجابة النموذجية وسلم التنقيط")}
<table><tbody><tr><th>التمرين</th><th>عناصر الإجابة</th><th>العلامة</th></tr>
<tr><td>الأول</td><td></td><td></td></tr><tr><td>الثاني</td><td></td><td></td></tr><tr><td>المجموع</td><td></td><td>20</td></tr></tbody></table>`,
};

const blank = "<p>..........</p>";
const parts = (title: string, names: string[]) =>
  head(title) + names.map((n) => `<h2>${n}</h2>${blank}`).join("");
const grid = (title: string, cols: string[], rows: string[]) =>
  `${head(title)}<table><tbody><tr>${cols.map((c) => `<th>${c}</th>`).join("")}</tr>${rows
    .map((r) => `<tr><td>${r}</td>${"<td></td>".repeat(cols.length - 1)}</tr>`)
    .join("")}</tbody></table>`;

// قوالب مقترحة لفضاء الترسيم، وليست نماذج رسمية
Object.assign(TEMPLATES, {
  "درس نموذجي": parts("درس نموذجي", ["الكفاءة المستهدفة", "الوضعية الانطلاقية", "بناء التعلمات", "الاستثمار", "التقويم الختامي"]),
  "عرض حال": parts("عرض حال لحل واجب", ["تقديم الواجب وأهدافه", "المكتسبات القبلية", "ملاحظات حول إنجاز التلاميذ", "طريقة الحل وسلم التنقيط", "الأخطاء المسجلة", "المعالجة المقترحة", "خلاصة"]),
  "شبكة تصحيح": grid("شبكة التصحيح", ["المعيار", "المؤشرات", "العلامة"], ["الملاءمة", "سلامة استعمال أدوات المادة", "الانسجام", "الإتقان"]),
  "تحليل الأخطاء": grid("تشخيص الأخطاء ومعالجتها", ["الخطأ", "سببه المحتمل", "المعالجة", "التلاميذ المعنيون"], ["", "", "", ""]),
  "ملف الترسيم": grid("قائمة مراجعة ملف الترسيم", ["الوثيقة", "متوفرة", "ملاحظات"], ["التوزيع السنوي", "المذكرات", "دفتر النصوص", "دفتر التنقيط", "نماذج الفروض والاختبارات وتصحيحها"]),
});

Object.assign(TEMPLATES, {
  "درس": parts("درس", ["أهداف الدرس", "المكتسبات القبلية", "وضعية الانطلاق", "عرض الدرس", "أمثلة", "الخلاصة", "تطبيق"]),
  "سلسلة تمارين": parts("سلسلة تمارين", ["التمرين الأول", "التمرين الثاني", "التمرين الثالث", "الحلول"]),
});

// تحويل نص الذكاء الاصطناعي إلى عناوين وقوائم وجداول، بعد تعطيل أي وسوم
function toHtml(text: string) {
  const inline = (v: string) =>
    v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
  let html = "";
  let open = "";
  const switchTo = (tag: string) => {
    if (open === tag) return;
    if (open) html += open === "table" ? "</tbody></table>" : `</${open}>`;
    if (tag) html += tag === "table" ? "<table><tbody>" : `<${tag}>`;
    open = tag;
  };
  text.split("\n").forEach((raw) => {
    const line = raw.trim();
    const heading = line.match(/^(#{1,4})\s+(.*)/);
    const bullet = line.match(/^[-*•]\s+(.*)/);
    const number = line.match(/^\d+[.)]\s+(.*)/);
    if (line.startsWith("|")) {
      if (/^[|\s:-]+$/.test(line)) return;
      switchTo("table");
      html += `<tr>${line.replace(/^\||\|$/g, "").split("|").map((c) => `<td>${inline(c.trim())}</td>`).join("")}</tr>`;
    } else if (bullet || number) {
      switchTo(bullet ? "ul" : "ol");
      html += `<li>${inline((bullet || number)![1])}</li>`;
    } else {
      switchTo("");
      if (heading) {
        const level = heading[1].length === 1 ? 1 : 2;
        html += `<h${level}>${inline(heading[2])}</h${level}>`;
      } else if (line) html += `<p>${inline(line)}</p>`;
    }
  });
  switchTo("");
  return html;
}

const LEVELS: Record<string, string[]> = {
  "التحضيري": ["التربية التحضيرية"],
  "الابتدائي": ["الأولى", "الثانية", "الثالثة", "الرابعة", "الخامسة"].map((n) => `السنة ${n} ابتدائي`),
  "المتوسط": ["الأولى", "الثانية", "الثالثة", "الرابعة"].map((n) => `السنة ${n} متوسط`),
  "الثانوي": ["الأولى", "الثانية", "الثالثة"].map((n) => `السنة ${n} ثانوي`),
};
const AI_TYPES = ["مذكرة درس", "درس", "سلسلة تمارين", "فرض", "اختبار", "سلم تنقيط", "عرض حال"];

// ربط أرقام محاور فضاء الترسيم بالقوالب
const TENURE: Record<string, string> = {
  "01": "درس نموذجي", "02": "مذكرة درس", "03": "عرض حال",
  "04": "شبكة تصحيح", "05": "تحليل الأخطاء", "06": "ملف الترسيم",
};

// تنظيف المحتوى المستورد من أي شيفرة
function clean(html: string) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc.querySelectorAll("script,style,iframe,object,embed,link,meta,form").forEach((e) => e.remove());
  doc.querySelectorAll("*").forEach((el) => {
    Array.from(el.attributes).forEach((a) => {
      if (/^on/i.test(a.name) || /^\s*javascript:/i.test(a.value)) el.removeAttribute(a.name);
    });
  });
  return doc.body.innerHTML;
}

const TEX: Record<string, string> = {
  "\\": "\\textbackslash{}", "{": "\\{", "}": "\\}", $: "\\$", "&": "\\&",
  "#": "\\#", "%": "\\%", _: "\\_", "^": "\\textasciicircum{}", "~": "\\textasciitilde{}",
};

function toTex(node: Node): string {
  if (node.nodeType === 3) return (node.textContent || "").replace(/[\\{}$&#%_^~]/g, (c) => TEX[c]);
  const el = node as HTMLElement;
  const inner = Array.from(el.childNodes).map(toTex).join("");
  switch (el.tagName) {
    case "H1": return `\n\\section*{${inner}}\n`;
    case "H2": case "H3": return `\n\\subsection*{${inner}}\n`;
    case "P": case "DIV": return `${inner}\n\n`;
    case "BR": return "\\newline ";
    case "B": case "STRONG": return `\\textbf{${inner}}`;
    case "UL": return `\\begin{itemize}\n${inner}\\end{itemize}\n`;
    case "OL": return `\\begin{enumerate}\n${inner}\\end{enumerate}\n`;
    case "LI": return `\\item ${inner}\n`;
    case "TABLE": {
      const rows = Array.from((el as HTMLTableElement).rows);
      const cols = Math.max(1, ...rows.map((r) => r.cells.length));
      const body = rows
        .map((r) => Array.from(r.cells).map((c) => toTex(c).trim().replace(/\n+/g, " ")).join(" & ") + " \\\\ \\hline")
        .join("\n");
      return `\\noindent\\begin{tabular}{|*{${cols}}{p{${(0.9 / cols).toFixed(2)}\\linewidth}|}}\n\\hline\n${body}\n\\end{tabular}\n\n`;
    }
    default: return inner;
  }
}

function download(name: string, data: string, type: string) {
  const url = URL.createObjectURL(new Blob(["\ufeff", data], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const DOC_CSS = `
.sheet{font-family:'Amiri','Traditional Arabic',serif;font-size:18px;line-height:1.9;outline:none}
.sheet h1{text-align:center;font-size:28px;font-weight:700;color:#064e3b;border-bottom:3px double #b8860b;padding-bottom:8px;margin:18px 0}
.sheet h2{font-size:21px;font-weight:700;color:#064e3b;margin:18px 0 6px}
.sheet table{width:100%;border-collapse:collapse;margin:12px 0}
.sheet td,.sheet th{border:1px solid #6b7280;padding:6px 10px;vertical-align:top}
.sheet th{background:#ecfdf5}
.sheet ol{list-style:decimal;padding-inline-start:28px}
.sheet ul{list-style:disc;padding-inline-start:28px}
@media print{.tools{display:none!important}.paper{box-shadow:none!important;padding:0!important}main{background:#fff!important;padding:0!important}}
`;

export default function StudioEditorPage() {
  const sheet = useRef<HTMLDivElement>(null);
  const [message, setMessage] = useState("");
  const [type, setType] = useState("مذكرة درس");
  const [stage, setStage] = useState("المتوسط");
  const [level, setLevel] = useState(LEVELS["المتوسط"][0]);
  const [subject, setSubject] = useState("");
  const [topic, setTopic] = useState("");
  const [useCurrent, setUseCurrent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function generate() {
    if (!subject.trim() || !topic.trim()) return setMessage("اكتب المادة وموضوع الوثيقة.");
    setLoading(true);
    setMessage("جارٍ التوليد، قد يستغرق ذلك دقيقة...");
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session) throw new Error("سجّل الدخول أولاً لاستعمال التوليد.");
      const source = useCurrent ? (sheet.current?.innerText || "").slice(0, 4000) : "";
      const response = await fetch("/api/studio/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${data.session.access_token}`,
        },
        body: JSON.stringify({
          type, stage, level, subject, difficulty: "متوسط",
          prompt: source
            ? `${topic.slice(0, 1500)}\n\nاعتمد على الوثيقة التالية:\n${source}`
            : topic.slice(0, 1500),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "تعذر التوليد.");
      // يُضاف الناتج في آخر الورقة دون محو ما كتبه الأستاذ
      sheet.current?.insertAdjacentHTML("beforeend", `<hr>${toHtml(result.content)}`);
      save();
      setMessage("أُضيف المحتوى في آخر الورقة. راجعه وتحقق من صحته قبل استعماله.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر التوليد.");
    } finally {
      setLoading(false);
    }
  }

  function setContent(html: string) {
    if (!sheet.current) return;
    sheet.current.innerHTML = html;
    save();
  }

  function save() {
    try {
      localStorage.setItem(STORE, sheet.current?.innerHTML || "");
    } catch {
      setMessage("تعذر الحفظ التلقائي. نزّل الوثيقة قبل إغلاق الصفحة.");
    }
  }

  useEffect(() => {
    const key = new URLSearchParams(window.location.search).get("t");
    const requested = key ? TEMPLATES[TENURE[key]] : undefined;
    const generated = localStorage.getItem("edudz_studio_result");
    if (requested) {
      const saved = localStorage.getItem(STORE);
      if (sheet.current) sheet.current.innerHTML = clean(saved || requested);
      // لا نمحو عملاً محفوظاً دون موافقة المستخدم
      if (saved && window.confirm("فتح قالب جديد سيستبدل عملك المحفوظ. هل تريد المتابعة؟")) {
        setContent(requested);
      } else if (!saved) {
        save();
      }
      window.history.replaceState(null, "", window.location.pathname);
    } else if (generated) {
      const div = document.createElement("div");
      generated.split("\n").forEach((line) => {
        const p = document.createElement("p");
        p.textContent = line;
        div.appendChild(p);
      });
      setContent(div.innerHTML);
      localStorage.removeItem("edudz_studio_result");
    } else if (sheet.current) {
      sheet.current.innerHTML = clean(localStorage.getItem(STORE) || TEMPLATES["مذكرة درس"]);
    }
  }, []);

  function replaceWith(html: string) {
    if (window.confirm("سيُستبدل المحتوى الحالي. هل تريد المتابعة؟")) setContent(html);
  }

  async function openWord(file?: File) {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) return setMessage("الحد الأقصى 10 ميغابايت.");
    try {
      const mammoth = (await import("mammoth")).default;
      const result = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() });
      replaceWith(clean(result.value));
      setMessage("فُتح الملف. قد تختلف بعض التنسيقات عن الأصل.");
    } catch {
      setMessage("تعذر فتح الملف. تأكد أنه بصيغة DOCX.");
    }
  }

  function saveWord() {
    const css = DOC_CSS.replace(/@media print.*\n/, "");
    download(
      "edudz.doc",
      `<html><head><meta charset="utf-8"><style>${css}</style></head><body dir="rtl"><div class="sheet">${sheet.current?.innerHTML}</div></body></html>`,
      "application/msword"
    );
  }

  function saveLatex() {
    if (!sheet.current) return;
    download(
      "edudz.tex",
      `% !TEX program = xelatex
\\documentclass[12pt]{article}
\\usepackage[margin=2cm]{geometry}
\\usepackage{polyglossia}
\\setmainlanguage{arabic}
\\setotherlanguage{french}
\\newfontfamily\\arabicfont[Script=Arabic]{Amiri}
\\begin{document}
${toTex(sheet.current)}
\\end{document}
`,
      "application/x-tex"
    );
  }

  const btn = "rounded-lg px-4 py-2 font-bold border border-emerald-800 text-emerald-900 bg-white hover:bg-emerald-50";

  return (
    <main dir="rtl" className="min-h-screen bg-stone-200 p-3 md:p-8">
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&display=swap');${DOC_CSS}`}</style>

      <div className="max-w-4xl mx-auto">
        <div className="tools space-y-3 mb-4">
          <Link href="/studio" className="font-semibold text-emerald-900">العودة إلى الاستوديو</Link>

          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold">قالب جديد:</span>
            {Object.keys(TEMPLATES).map((name) => (
              <button key={name} className={btn} onClick={() => replaceWith(TEMPLATES[name])}>{name}</button>
            ))}
            <label className={`${btn} cursor-pointer`}>
              فتح ملف Word
              <input type="file" accept=".docx" className="hidden"
                onChange={(e) => { openWord(e.target.files?.[0]); e.target.value = ""; }} />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold">تنزيل:</span>
            <button className={btn} onClick={() => window.print()}>PDF</button>
            <button className={btn} onClick={saveWord}>Word</button>
            <button className={btn} onClick={saveLatex}>LaTeX</button>
          </div>

          <fieldset className="grid gap-2 rounded-2xl border border-amber-600/40 bg-white p-4 sm:grid-cols-2">
            <legend className="px-2 font-black text-emerald-900">توليد بالذكاء الاصطناعي</legend>
            <select aria-label="نوع الوثيقة" className={btn} value={type} onChange={(e) => setType(e.target.value)}>
              {AI_TYPES.map((v) => <option key={v}>{v}</option>)}
            </select>
            <input aria-label="المادة" placeholder="المادة" className={btn} value={subject} onChange={(e) => setSubject(e.target.value)} />
            <select aria-label="الطور" className={btn} value={stage}
              onChange={(e) => { setStage(e.target.value); setLevel(LEVELS[e.target.value][0]); }}>
              {Object.keys(LEVELS).map((v) => <option key={v}>{v}</option>)}
            </select>
            <select aria-label="المستوى" className={btn} value={level} onChange={(e) => setLevel(e.target.value)}>
              {LEVELS[stage].map((v) => <option key={v}>{v}</option>)}
            </select>
            <textarea aria-label="الموضوع" placeholder="الموضوع وتفاصيل الطلب، مثل: التركيب الضوئي مع تمرينين"
              className={`${btn} font-normal sm:col-span-2`} rows={3} value={topic} onChange={(e) => setTopic(e.target.value)} />
            <label className="flex items-center gap-2 sm:col-span-2">
              <input type="checkbox" checked={useCurrent} onChange={(e) => setUseCurrent(e.target.checked)} />
              اعتمد على محتوى الورقة الحالية
            </label>
            <button disabled={loading} onClick={generate}
              className="rounded-lg bg-emerald-900 px-4 py-3 font-bold text-white disabled:opacity-50 sm:col-span-2">
              {loading ? "جارٍ التوليد..." : "ولّد"}
            </button>
          </fieldset>

          <p role="status" className="text-sm text-slate-700">
            {message || "اضغط داخل الورقة للتعديل. يُحفظ عملك تلقائياً في هذا المتصفح."}
          </p>
        </div>

        <div className="paper bg-white shadow-xl p-5 md:p-14">
          <div ref={sheet} className="sheet" contentEditable suppressContentEditableWarning onInput={save} />
        </div>
      </div>
    </main>
  );
}
