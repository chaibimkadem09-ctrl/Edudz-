"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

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
    const generated = localStorage.getItem("edudz_studio_result");
    if (generated) {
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
