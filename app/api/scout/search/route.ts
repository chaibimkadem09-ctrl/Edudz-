import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function getClients() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const tavilyKey = process.env.TAVILY_API_KEY;

  if (!url || !anonKey || !serviceKey || !tavilyKey) {
    throw new Error("إعدادات الخدمة غير مكتملة.");
  }

  return {
    authClient: createClient(url, anonKey),
    adminClient: createClient(url, serviceKey),
    tavilyKey,
  };
}

async function authenticate(request: NextRequest) {
  const authorization = request.headers.get("authorization");

  if (!authorization?.startsWith("Bearer ")) {
    throw new Error("يرجى تسجيل الدخول.");
  }

  const { authClient, adminClient, tavilyKey } = getClients();

  const token = authorization.slice(7).trim();

  const { data, error } = await authClient.auth.getUser(token);

  if (error || !data.user) {
    throw new Error("جلسة الدخول غير صالحة.");
  }

  const { data: profile, error: profileError } = await adminClient
    .from("profiles")
    .select("id, role, stage, subject")
    .eq("id", data.user.id)
    .maybeSingle();

  if (profileError) {
    throw new Error("تعذر التحقق من ملف الأستاذ.");
  }

  if (!profile) {
    throw new Error("لم يتم العثور على ملف المستخدم.");
  }

  return {
    user: data.user,
    profile,
    adminClient,
    tavilyKey,
  };
}

// ===== البحث في قنوات Telegram العامة =====
function cleanHtml(value: string): string {
  return value
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .trim();
}

function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي");
}

const FORMATS: Record<string, RegExp> = {
  pdf: /\.pdf(?:$|[?#])/i,
  word: /\.docx?(?:$|[?#])/i,
  latex: /\.tex(?:$|[?#])/i,
};
const ANY_FILE = /\.(pdf|docx?|tex)(?:$|[?#])/i;
const DRIVE_FILE = /^https:\/\/(drive\.google\.com\/(file\/d\/|open\?id=|uc\?)|docs\.google\.com\/document\/d\/)/i;

const BLOCKED = [
  "youtube.com", "youtu.be", "facebook.com", "tiktok.com", "instagram.com",
  "twitter.com", "x.com", "pinterest.com", "reddit.com", "linkedin.com",
];

// كلمات عامة لا تحدد موضوع البحث
const GENERIC = new Set(
  ("مذكره مذكرات درس دروس اختبار اختبارات فرض فروض تمرين تمارين ملخص حل حلول " +
   "في من عن علي مع حول سنه مستوي طور اولي ثانيه ثالثه رابعه خامسه " +
   "ابتدائي متوسط ثانوي تحضيري pdf word latex").split(" ")
);

function topicWords(query: string): string[] {
  const words = normalize(query)
    .split(/\s+/)
    .map((w) => w.replace(/^(وال|بال|ال)/, ""))
    .filter((w) => w.length >= 2);
  const topic = words.filter((w) => !GENERIC.has(w));
  return topic.length ? topic : words;
}

function isRelevant(text: string, words: string[]): boolean {
  const haystack = normalize(text);
  const found = words.filter((w) => haystack.includes(w)).length;
  const needed = words.length <= 3 ? words.length : Math.ceil((words.length * 2) / 3);
  return found > 0 && found >= needed;
}

function readableName(url: string): string {
  const last = url.split(/[?#]/)[0].split("/").pop() || url;
  try {
    return decodeURIComponent(last).replace(/[_+]/g, " ");
  } catch {
    return last;
  }
}

// يستخرج روابط الملفات المباشرة من نتيجة بحث
function filesFromResult(item: any) {
  const url = String(item.url || "");
  const title = String(item.title || "");

  if (ANY_FILE.test(url)) {
    return [{ url, title: title || readableName(url), context: `${title} ${item.content || ""} ${readableName(url)}` }];
  }

  const raw = String(item.raw_content || "");
  const files: { url: string; title: string; context: string }[] = [];
  const pattern = /(?:\[([^\]\n]{0,200})\]\()?(https?:\/\/(?:(?:drive|docs)\.google\.com\/[^\s()<>"'\]]+|[^\s()<>"'\]]+\.(?:pdf|docx?|tex)(?![a-z0-9])))/gi;

  for (const match of raw.matchAll(pattern)) {
    if (!ANY_FILE.test(match[2]) && !DRIVE_FILE.test(match[2])) continue;
    const label = match[1]?.trim() || "";
    const name = readableName(match[2]);
    files.push({
      url: match[2],
      title: label.length > 8 ? label : title || name,
      // عنوان الصفحة يفيد عندما يكون اسم الملف أرقاماً أو رابط Drive
      context: `${title} ${label} ${name}`,
    });
  }

  return files;
}

async function searchWeb(
  tavilyKey: string,
  searchQuery: string
): Promise<any[]> {
  const response = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_key: tavilyKey,
      query: searchQuery.slice(0, 390),
      search_depth: "advanced",
      max_results: 20,
      include_answer: false,
      include_raw_content: "markdown",
      exclude_domains: BLOCKED,
    }),
    signal: AbortSignal.timeout(25000),
    cache: "no-store",
  });

  if (!response.ok) {
    console.error("Tavily API error:", response.status, await response.text());
    throw new Error(`خطأ محرك البحث (${response.status})`);
  }

  return (await response.json()).results || [];
}

async function searchChannel(channel: string, query: string, format: string) {
  const words = topicWords(query);
  const response = await fetch(
    `https://t.me/s/${channel}?q=${encodeURIComponent(
      // نرسل الكلمات كما كتبها المستخدم، دون الكلمات العامة
      query.split(/\s+/).filter((w) => !GENERIC.has(normalize(w))).join(" ") || query
    )}`,
    {
      headers: { Accept: "text/html" },
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
      redirect: "error",
    }
  );

  if (!response.ok) {
    throw new Error(`Telegram HTTP ${response.status}`);
  }

  const html = await response.text();

  return html
    .split('data-post="')
    .slice(1)
    .map((block) => {
      const id = block.match(/^[^"\/]+\/(\d+)"/)?.[1];
      const text = cleanHtml(
        block.match(/tgme_widget_message_text[^>]*>([\s\S]*?)<\/div>/)?.[1] || ""
      );
      const fileName = cleanHtml(
        block.match(/tgme_widget_message_document_title[^>]*>([\s\S]*?)<\/div>/)?.[1] || ""
      );

      // ملفات فقط، بالصيغة المطلوبة
      if (!(FORMATS[format] || ANY_FILE).test(fileName)) {
        return null;
      }

      if (!id || !isRelevant(`${fileName} ${text}`, words)) {
        return null;
      }

      return {
        title: (fileName || text.split("\n")[0]).slice(0, 200),
        url: `https://t.me/${channel}/${id}`,
        content: [
          `📨 من قناة Telegram @${channel} (لم تتم مراجعته)`,
          fileName ? `📎 ${fileName}` : "",
          text.slice(0, 1500),
        ]
          .filter(Boolean)
          .join("\n"),
      };
    })
    .filter((item) => item !== null)
    .reverse()
    .slice(0, 5);
}

async function searchTelegram(query: string, format: string) {
  const channels = (process.env.TELEGRAM_PUBLIC_CHANNELS || "")
    .split(",")
    .map((value) => value.trim().replace(/^@/, ""))
    .filter((value) => /^[a-zA-Z0-9_]{5,64}$/.test(value))
    .slice(0, 10);

  const settled = await Promise.allSettled(
    channels.map((channel) => searchChannel(channel, query, format))
  );

  return settled.flatMap((result) => {
    if (result.status === "fulfilled") return result.value;
    console.error("Telegram search error:", result.reason);
    return [];
  });
}

export async function POST(request: NextRequest) {
  try {
    const {
      profile,
      adminClient,
      tavilyKey,
    } = await authenticate(request);

    const body = await request.json();

    const query = String(body.query || "").trim();
    const task = String(body.task || "بحث موارد").trim();
    const stage = String(body.stage || profile.stage || "").trim();
    const level = String(body.level || "").trim();
    const subject = String(body.subject || "").trim();
    const format = ["pdf", "word", "latex"].includes(body.format)
      ? String(body.format)
      : "";

    if (query.length < 3) {
      return NextResponse.json(
        {
          success: false,
          message: "يرجى إدخال عبارة بحث واضحة.",
        },
        { status: 400 }
      );
    }

    if (query.length > 500) {
      return NextResponse.json(
        {
          success: false,
          message: "عبارة البحث طويلة جداً.",
        },
        { status: 400 }
      );
    }

    const base = [query, subject, level, stage].filter(Boolean).join(" ");
    const extensions =
      ({ pdf: ["PDF"], word: ["Word docx"], latex: ["LaTeX tex"] } as Record<string, string[]>)[format] ||
      ["PDF تحميل", "Word docx تحميل"];

    const [telegramResults, ...web] = await Promise.all([
      searchTelegram(query, format),
      ...extensions.map((ext) =>
        searchWeb(tavilyKey, `${base} ${ext}`).catch((error) => {
          console.error("Web search error:", error);
          return null;
        })
      ),
    ]);

    if (web.every((list) => list === null) && !telegramResults.length) {
      throw new Error("تعذر الوصول إلى خدمة البحث. حاول مجدداً.");
    }

    const words = topicWords(query);
    const seen = new Set<string>();
    const webResults = web
      .flatMap((list) => list || [])
      .flatMap((item: any) =>
        filesFromResult(item).map((file) => ({ ...file, score: Number(item.score || 0) }))
      )
      .filter((file) => {
        if (seen.has(file.url)) return false;
        // روابط Drive لا تظهر صيغتها، فتُقبل مع «كل الصيغ» فقط
        if (
          !(FORMATS[format] || ANY_FILE).test(file.url) &&
          !(!format && DRIVE_FILE.test(file.url))
        )
          return false;
        if (BLOCKED.some((d) => new RegExp(`//([^/]*\\.)?${d.replace(".", "\\.")}/`).test(file.url))) return false;
        if (!isRelevant(file.context, words)) return false;
        seen.add(file.url);
        return true;
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 20)
      .map((file) => ({
        title: file.title.slice(0, 300),
        url: file.url,
        content: `📄 ملف ${file.url.match(ANY_FILE)?.[1].toUpperCase() || "على Google Drive"} من ${new URL(file.url).hostname}`,
        score: file.score,
      }));

    // عند قلة الملفات نضيف صفحات ذات صلة يكون التحميل داخلها
    const pageResults =
      telegramResults.length + webResults.length >= 8
        ? []
        : web
            .flatMap((list) => list || [])
            .filter((item: any) => {
              const url = String(item.url || "");
              if (!url || seen.has(url) || ANY_FILE.test(url)) return false;
              if (!isRelevant(`${item.title} ${item.content}`, words)) return false;
              seen.add(url);
              return true;
            })
            .slice(0, 8)
            .map((item: any) => ({
              title: String(item.title || "صفحة تعليمية").slice(0, 300),
              url: String(item.url),
              content: `🌐 صفحة حول الموضوع، قد يكون التحميل داخلها\n${String(item.content || "").slice(0, 300)}`,
              score: Number(item.score || 0),
            }));

    const results = [...telegramResults, ...webResults, ...pageResults];

    let savedCount = 0;

    if (results.length > 0) {
      const records = results.map((item: any) => ({
        title: item.title,
        source_url: item.url,
        description: item.content,
        platform: new URL(item.url).hostname,
        stage: stage || null,
        level: level || null,
        subject: subject || null,
        resource_type: task,
        rights_status: "pending",
        review_status: "pending",
      }));

      const { data: saved, error: saveError } = await adminClient
        .from("discovered_resources")
        .upsert(records, {
          onConflict: "source_url",
          ignoreDuplicates: true,
        })
        .select("id");

      if (saveError) {
        console.error("Save resources error:", saveError.message);

        throw new Error(
          "اكتمل البحث، لكن تعذر حفظ النتائج في قاعدة البيانات."
        );
      }

      savedCount = saved?.length || 0;
    }

    // موارد المكتبة المعتمدة تظهر أولاً. فشلها لا يوقف البحث.
    const { data: library, error: libraryError } = await adminClient
      .from("resources")
      .select("title, description, source_url, file_url, subject")
      .eq("is_published", true)
      .limit(1000);

    if (libraryError) console.error("Library search error:", libraryError.message);

    const libraryResults = (library || [])
      .filter((item: any) => {
        const link = String(item.file_url || item.source_url || "");
        if (!/^https?:\/\//i.test(link)) return false;
        if (FORMATS[format] && !FORMATS[format].test(link)) return false;
        if (subject && item.subject && item.subject !== subject) return false;
        return isRelevant(`${item.title} ${item.description || ""}`, words);
      })
      .slice(0, 10)
      .map((item: any) => ({
        title: String(item.title),
        url: String(item.file_url || item.source_url),
        content: `⭐ من مكتبة EduDz\n${String(item.description || "").slice(0, 300)}`,
      }));

    const libraryUrls = new Set(libraryResults.map((item) => item.url));
    const allResults = [
      ...libraryResults,
      ...results.filter((item: any) => !libraryUrls.has(item.url)),
    ];

    return NextResponse.json({
      success: true,
      query,
      results: allResults,
      total: allResults.length,
      saved: savedCount,
      message: "اكتمل البحث بنجاح.",
    });

  } catch (error) {
    console.error(
      "EduDz search error:",
      error instanceof Error ? error.message : error
    );

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "حدث خطأ غير متوقع أثناء البحث.",
      },
      { status: 500 }
    );
  }
        }
