import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const TELEGRAM_BASE = "https://t.me/s/";
const MAX_CHANNELS = 10;
const MAX_POSTS = 30;
const TIMEOUT = 12000;

type ScannedResource = {
  title: string;
  source_url: string;
  file_url: string | null;
  description: string;
  platform: string;
  stage: string | null;
  level: string | null;
  subject: string | null;
  resource_type: string | null;
};

function decode(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) =>
      String.fromCodePoint(Number(n))
    );
}

function clean(value: string): string {
  return decode(
    value
      .replace(/<script[\s\S]*?<\/script>/gi, "")
      .replace(/<style[\s\S]*?<\/style>/gi, "")
      .replace(/<[^>]+>/g, " ")
  )
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 2500);
}

function classify(text: string) {
  const value = text.toLowerCase();

  let stage: string | null = null;
  let level: string | null = null;
  let subject: string | null = null;
  let resource_type: string | null = null;

  if (/تحضيري|التحضيري/.test(value)) stage = "التحضيري";
  else if (/ابتدائي|الابتدائي/.test(value)) stage = "الابتدائي";
  else if (/متوسط|المتوسط/.test(value)) stage = "المتوسط";
  else if (/ثانوي|الثانوي|بكالوريا|باك/.test(value)) stage = "الثانوي";

  const levels = [
    ["السنة الأولى", /السنة الأولى|1as|1am|1ap/],
    ["السنة الثانية", /السنة الثانية|2as|2am|2ap/],
    ["السنة الثالثة", /السنة الثالثة|3as|3am|3ap/],
    ["السنة الرابعة", /السنة الرابعة|4am|4ap/],
    ["السنة الخامسة", /السنة الخامسة|5ap/],
  ] as const;

  for (const [name, pattern] of levels) {
    if (pattern.test(value)) {
      level = name;
      break;
    }
  }

  const subjects = [
    ["الرياضيات", /رياضيات|mathématiques|mathematics/],
    ["الفيزياء", /فيزياء|physique|physics/],
    ["العلوم الطبيعية", /علوم الطبيعة|علوم طبيعية|sciences naturelles/],
    ["اللغة العربية", /اللغة العربية|عربية|arabe/],
    ["اللغة الفرنسية", /اللغة الفرنسية|فرنسية|français/],
    ["اللغة الإنجليزية", /اللغة الإنجليزية|انجليزية|anglais/],
    ["التاريخ والجغرافيا", /تاريخ|جغرافيا|histoire|géographie/],
    ["الفلسفة", /فلسفة|philosophie/],
    ["العلوم الإسلامية", /علوم إسلامية|التربية الإسلامية/],
    ["الإعلام الآلي", /إعلام آلي|informatique/],
    ["التسيير والاقتصاد", /تسيير|اقتصاد|gestion|économie/],
  ] as const;

  for (const [name, pattern] of subjects) {
    if (pattern.test(value)) {
      subject = name;
      break;
    }
  }

  if (/اختبار|فرض|امتحان|موضوع/.test(value)) {
    resource_type = "اختبار";
  } else if (/تمارين|تطبيقات/.test(value)) {
    resource_type = "تمارين";
  } else if (/مذكرة|تحضير درس/.test(value)) {
    resource_type = "مذكرة";
  } else if (/درس|ملخص/.test(value)) {
    resource_type = "درس";
  } else if (/تصحيح|حل مفصل|الحل/.test(value)) {
    resource_type = "حل";
  }

  return { stage, level, subject, resource_type };
}

function extractPdfLinks(html: string): string[] {
  const links = new Set<string>();

  const matches = html.match(
    /https?:\/\/[^\s"'<>]+?\.pdf(?:\?[^\s"'<>]*)?/gi
  ) || [];

  for (const match of matches) {
    try {
      const url = new URL(decode(match));

      if (
        url.protocol === "https:" &&
        !url.username &&
        !url.password
      ) {
        links.add(url.href);
      }
    } catch {
      continue;
    }
  }

  return [...links];
}

function extractPosts(html: string, channel: string) {
  const blocks =
    html.match(
      /<div[^>]*class="[^"]*tgme_widget_message_wrap[^"]*"[\s\S]*?<\/div>\s*<\/div>/gi
    ) || [];

  const results: Array<{
    title: string;
    description: string;
    source_url: string;
    file_url: string | null;
  }> = [];

  for (const block of blocks.slice(-MAX_POSTS)) {
    const text = clean(block);

    if (text.length < 15) continue;

    const messageId =
      block.match(/data-post="[^"]+\/(\d+)"/i)?.[1];

    if (!messageId) continue;

    const sourceUrl =
      `https://t.me/${channel}/${messageId}`;

    const pdfLinks = extractPdfLinks(block);

    const title =
      text.split(/[.!؟\n]/)[0].slice(0, 180) ||
      "مورد تعليمي من Telegram";

    results.push({
      title,
      description: text,
      source_url: sourceUrl,
      file_url: pdfLinks[0] || null,
    });
  }

  return results;
}

async function scanChannel(channel: string) {
  if (!/^[a-zA-Z0-9_]{5,64}$/.test(channel)) {
    throw new Error("اسم القناة غير صالح");
  }

  const response = await fetch(
    `${TELEGRAM_BASE}${encodeURIComponent(channel)}`,
    {
      headers: {
        "User-Agent": "Mozilla/5.0 EduDz-Scout/1.0",
        Accept: "text/html",
      },
      signal: AbortSignal.timeout(TIMEOUT),
      cache: "no-store",
      redirect: "error",
    }
  );

  if (!response.ok) {
    throw new Error(`Telegram HTTP ${response.status}`);
  }

  const html = await response.text();

  return extractPosts(html, channel);
}

async function getAdmin(request: NextRequest) {
  const token = request.headers
    .get("authorization")
    ?.replace(/^Bearer\s+/i, "");

  if (!token) {
    return { client: null, error: "يرجى تسجيل الدخول" };
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !anonKey || !serviceKey) {
    return { client: null, error: "إعدادات الخادم غير مكتملة" };
  }

  const authClient = createClient(url, anonKey);
  const adminClient = createClient(url, serviceKey);

  const { data, error } = await authClient.auth.getUser(token);

  if (error || !data.user) {
    return { client: null, error: "جلسة الدخول غير صالحة" };
  }

  const { data: profile } = await adminClient
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();

  if (profile?.role !== "admin") {
    return { client: null, error: "غير مصرح بالدخول" };
  }

  return { client: adminClient, error: null };
}

export async function GET() {
  return NextResponse.json({
    success: true,
    service: "EduDz Telegram AI Scanner",
    status: "online",
  });
}

export async function POST(request: NextRequest) {
  const { client, error } = await getAdmin(request);

  if (!client) {
    return NextResponse.json(
      { success: false, message: error },
      { status: 401 }
    );
  }

  const channels = (
    process.env.TELEGRAM_PUBLIC_CHANNELS || ""
  )
    .split(",")
    .map((value) => value.trim().replace(/^@/, ""))
    .filter(Boolean)
    .slice(0, MAX_CHANNELS);

  if (!channels.length) {
    return NextResponse.json({
      success: false,
      message: "لم يتم إعداد TELEGRAM_PUBLIC_CHANNELS",
    }, { status: 400 });
  }

  let found = 0;
  let saved = 0;
  const errors: string[] = [];

  for (const channel of channels) {
    try {
      const posts = await scanChannel(channel);

      found += posts.length;

      for (const post of posts) {
        const classification = classify(
          `${post.title} ${post.description}`
        );

        const resource: ScannedResource = {
          title: post.title,
          source_url: post.source_url,
          file_url: post.file_url,
          description: post.description,
          platform: "telegram",
          ...classification,
        };

        const { error: saveError } = await client
          .from("discovered_resources")
          .upsert(resource, {
            onConflict: "source_url",
            ignoreDuplicates: true,
          });

        if (saveError) {
          errors.push(
            `${channel}: ${saveError.message}`
          );
        } else {
          saved++;
        }
      }
    } catch (err) {
      errors.push(
        `${channel}: ${
          err instanceof Error
            ? err.message
            : "خطأ غير معروف"
        }`
      );
    }
  }

  return NextResponse.json({
    success: errors.length === 0,
    service: "EduDz Telegram AI Scanner",
    channels_checked: channels.length,
    resources_found: found,
    resources_saved: saved,
    errors,
  });
}
