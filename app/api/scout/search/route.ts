import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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

async function searchChannel(channel: string, query: string, format: string) {
  const response = await fetch(
    `https://t.me/s/${channel}?q=${encodeURIComponent(query)}`,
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
  const words = normalize(query).split(/\s+/).filter((w) => w.length >= 3);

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

      const haystack = normalize(`${fileName} ${text}`);
      const matches = words.filter((w) => haystack.includes(w)).length;

      if (FORMATS[format] && !FORMATS[format].test(fileName)) {
        return null;
      }

      if (!id || matches === 0 || matches < Math.ceil(words.length / 2)) {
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
    const subject = String(body.subject || profile.subject || "").trim();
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

    const searchQuery = [
      query,
      stage,
      level,
      subject,
      "التعليم في الجزائر",
      "موارد تعليمية",
      { pdf: "PDF", word: "Word docx", latex: "LaTeX tex" }[format],
    ]
      .filter(Boolean)
      .join(" ");

    const telegramSearch = searchTelegram(query, format);

    let tavilyResponse: Response;

    try {
      tavilyResponse = await fetch(
        "https://api.tavily.com/search",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            api_key: tavilyKey,
            query: searchQuery,
            search_depth: "advanced",
            topic: "general",
            max_results: 10,
            include_answer: false,
            include_raw_content: false,
          }),
          cache: "no-store",
        }
      );
    } catch {
      throw new Error("تعذر الوصول إلى خدمة البحث. تحقق من الاتصال بالإنترنت.");
    }

    if (!tavilyResponse.ok) {
      const errorText = await tavilyResponse.text();

      console.error(
        "Tavily API error:",
        tavilyResponse.status,
        errorText
      );

      throw new Error(
        `خطأ محرك البحث (${tavilyResponse.status}): ${errorText.slice(0, 300)}`
      );
    }

    const searchData = await tavilyResponse.json();

    const webResults = (searchData.results || [])
      .filter((item: any) => item.url && item.title)
      .map((item: any) => ({
        title: String(item.title).slice(0, 500),
        url: String(item.url),
        content: String(item.content || "").slice(0, 5000),
        score: Number(item.score || 0),
      }));

    // الروابط المباشرة للصيغة المطلوبة تظهر أولاً
    if (format) {
      webResults.sort(
        (a: any, b: any) =>
          Number(FORMATS[format].test(b.url)) -
          Number(FORMATS[format].test(a.url))
      );
    }

    const results = [...(await telegramSearch), ...webResults];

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

    return NextResponse.json({
      success: true,
      query,
      results,
      total: results.length,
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
