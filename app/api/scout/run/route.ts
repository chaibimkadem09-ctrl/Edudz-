import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_BYTES = 2 * 1024 * 1024;
const TIMEOUT = 12000;
const MAX_ITEMS_PER_SOURCE = 100;

const ALLOWED_HOSTS = new Set([
  "education.gov.dz",
  "raji3dz.com",
  "fikradz.com",
  "dzmadrassa.com",
  "www.dzexams.com",
  "dzexams.com",
  "ruyadz.com",
  "elbassair.net",
  "eddirasa.com",
  "www.eljad.com",
  "elj ad.com".replace(" ", ""),
]);

type ResourceItem = {
  title: string;
  link: string;
  description: string;
  published: string;
  fileUrl: string | null;
};

function decode(value: string): string {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) =>
      String.fromCodePoint(parseInt(n, 16))
    )
    .replace(/&#(\d+);/g, (_, n: string) =>
      String.fromCodePoint(Number(n))
    );
}

function cleanText(value: string): string {
  return decode(
    value
      .replace(/<script\b[\s\S]*?<\/script>/gi, "")
      .replace(/<style\b[\s\S]*?<\/style>/gi, "")
      .replace(/<[^>]*>/g, " ")
  )
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 3000);
}

function extractTag(block: string, tag: string): string {
  const match = block.match(
    new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, "i")
  );

  return match ? decode(match[1].trim()) : "";
}

function validDate(value: string): string | null {
  if (!value) return null;

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? null
    : date.toISOString();
}

function classify(title: string, description: string) {
  const text = `${title} ${description}`.toLowerCase();

  let stage: string | null = null;
  let level: string | null = null;
  let subject: string | null = null;
  let resourceType: string | null = null;

  if (/تحضيري|التحضيري/.test(text)) stage = "التحضيري";
  else if (/ابتدائي|الابتدائي/.test(text)) stage = "الابتدائي";
  else if (/متوسط|المتوسط/.test(text)) stage = "المتوسط";
  else if (/ثانوي|الثانوي|بكالوريا|باك/.test(text)) stage = "الثانوي";

  const levels = [
    ["السنة الأولى", /السنة الأولى|1as|1am|1ap/],
    ["السنة الثانية", /السنة الثانية|2as|2am|2ap/],
    ["السنة الثالثة", /السنة الثالثة|3as|3am|3ap/],
    ["السنة الرابعة", /السنة الرابعة|4am|4ap/],
    ["السنة الخامسة", /السنة الخامسة|5ap/],
  ] as const;

  for (const [name, pattern] of levels) {
    if (pattern.test(text)) {
      level = name;
      break;
    }
  }

  const subjects = [
    ["الرياضيات", /رياضيات|mathématiques|mathematics|math/],
    ["العلوم الطبيعية", /علوم الطبيعة|علوم طبيعية|sciences naturelles/],
    ["الفيزياء", /فيزياء|physique|physics/],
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
    if (pattern.test(text)) {
      subject = name;
      break;
    }
  }

  if (/اختبار|فرض|امتحان|موضوع/.test(text)) {
    resourceType = "اختبار";
  } else if (/تمارين|تطبيقات/.test(text)) {
    resourceType = "تمارين";
  } else if (/مذكرة|تحضير درس/.test(text)) {
    resourceType = "مذكرة";
  } else if (/درس|ملخص/.test(text)) {
    resourceType = "درس";
  } else if (/تصحيح|حل مفصل|الحل/.test(text)) {
    resourceType = "حل";
  }

  return {
    stage,
    level,
    subject,
    resource_type: resourceType,
  };
}

function parseFeed(xml: string): ResourceItem[] {
  const blocks = xml.match(/<(item|entry)\b[\s\S]*?<\/\1>/gi) || [];

  return blocks.map((item) => {
    const title = extractTag(item, "title");

    const linkTag = item.match(/<link\b[^>]*>/i);
    const linkAttribute = linkTag?.[0].match(/href=["']([^"']+)["']/i);

    const link =
      extractTag(item, "link") ||
      linkAttribute?.[1] ||
      extractTag(item, "guid");

    const description =
      extractTag(item, "description") ||
      extractTag(item, "summary") ||
      extractTag(item, "content");

    const published =
      extractTag(item, "pubDate") ||
      extractTag(item, "published") ||
      extractTag(item, "updated");

    return {
      title: cleanText(title),
      link: link.trim(),
      description: cleanText(description),
      published,
      fileUrl: null,
    };
  }).filter((item) => item.title && item.link)
    .slice(0, MAX_ITEMS_PER_SOURCE);
}

function parseHtml(html: string, baseUrl: string): ResourceItem[] {
  const results: ResourceItem[] = [];

  const pageDescription =
    html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i)?.[1] ||
    "";

  const base = new URL(baseUrl);
  const anchors = html.match(/<a\b[^>]*>[\s\S]*?<\/a>/gi) || [];

  for (const anchor of anchors) {
    const href = anchor.match(/\bhref=["']([^"']+)["']/i)?.[1] || "";
    const title = cleanText(anchor);

    if (!href || title.length < 3) continue;

    let target: URL;

    try {
      target = new URL(href, base);
    } catch {
      continue;
    }

    if (!["http:", "https:"].includes(target.protocol)) continue;
    if (target.hostname !== base.hostname) continue;

    if (/login|logout|register|share|facebook|twitter|instagram/i.test(target.href)) {
      continue;
    }

    const isFile =
      /\.(pdf|doc|docx|ppt|pptx|xls|xlsx|odt|zip)(?:$|\?)/i.test(target.href);

    results.push({
      title,
      link: target.href,
      description: cleanText(pageDescription),
      published: "",
      fileUrl: isFile ? target.href : null,
    });

    if (results.length >= MAX_ITEMS_PER_SOURCE) break;
  }

  if (results.length === 0) {
    const pageTitle = cleanText(
      html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || ""
    );

    if (pageTitle) {
      results.push({
        title: pageTitle,
        link: baseUrl,
        description: cleanText(pageDescription),
        published: "",
        fileUrl: null,
      });
    }
  }

  return results;
}

function isPrivateIPv4(ip: string): boolean {
  const parts = ip.split(".").map(Number);

  if (parts.length !== 4 || parts.some((n) => n < 0 || n > 255)) {
    return true;
  }

  const [a, b] = parts;

  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127) ||
    a >= 224
  );
}

function isPrivateIPv6(ip: string): boolean {
  const value = ip.toLowerCase();

  return (
    value === "::" ||
    value === "::1" ||
    value.startsWith("fc") ||
    value.startsWith("fd") ||
    value.startsWith("fe80:") ||
    value.startsWith("::ffff:")
  );
}

async function validateSourceUrl(value: string): Promise<URL> {
  const url = new URL(value);

  if (url.protocol !== "https:") {
    throw new Error("يُسمح بمصادر HTTPS فقط");
  }

  if (url.username || url.password) {
    throw new Error("بيانات الدخول داخل الرابط غير مسموحة");
  }

  if (url.port && url.port !== "443") {
    throw new Error("المنفذ غير مسموح");
  }

  const hostname = url.hostname.toLowerCase();

  if (
    !ALLOWED_HOSTS.has(hostname) ||
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    isIP(hostname)
  ) {
    throw new Error("نطاق المصدر غير مسموح");
  }

  const addresses = await lookup(hostname, { all: true });

  if (!addresses.length) {
    throw new Error("تعذر التحقق من عنوان المصدر");
  }

  for (const address of addresses) {
    if (
      address.family === 4
        ? isPrivateIPv4(address.address)
        : isPrivateIPv6(address.address)
    ) {
      throw new Error("عنوان شبكة داخلية غير مسموح");
    }
  }

  return url;
}

async function readLimited(
  response: Response,
  maxBytes: number
): Promise<string> {
  if (!response.body) throw new Error("استجابة المصدر فارغة");

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      total += value.byteLength;

      if (total > maxBytes) {
        await reader.cancel();
        throw new Error("حجم الصفحة يتجاوز الحد المسموح");
      }

      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const combined = new Uint8Array(total);
  let offset = 0;

  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return new TextDecoder("utf-8", { fatal: false }).decode(combined);
}

async function fetchSource(url: string) {
  const parsed = await validateSourceUrl(url);

  const response = await fetch(parsed.href, {
    headers: {
      "User-Agent": "EduDz-Scout/1.2",
      Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml, text/html",
    },
    signal: AbortSignal.timeout(TIMEOUT),
    cache: "no-store",
    redirect: "error",
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const contentType = response.headers.get("content-type") || "";

  if (!/xml|rss|atom|html|text\/plain/i.test(contentType)) {
    throw new Error("نوع المحتوى غير مدعوم");
  }

  const length = Number(response.headers.get("content-length") || 0);

  if (length > MAX_BYTES) {
    throw new Error("حجم الصفحة يتجاوز الحد المسموح");
  }

  return {
    content: await readLimited(response, MAX_BYTES),
    contentType,
  };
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

  const { data: profile, error: profileError } = await adminClient
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();

  if (profileError || profile?.role !== "admin") {
    return { client: null, error: "غير مصرح بالدخول" };
  }

  return { client: adminClient, error: null };
}

export async function GET() {
  return NextResponse.json({
    success: true,
    service: "EduDz Scout",
    status: "online",
    message: "محرك البحث متصل",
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

  let runId: string | null = null;

  try {
    const body = await request.json().catch(() => ({}));

    const sourceId =
      typeof body.source_id === "string" ? body.source_id : null;

    if (sourceId && !/^[0-9a-f-]{36}$/i.test(sourceId)) {
      return NextResponse.json(
        { success: false, message: "معرّف المصدر غير صالح" },
        { status: 400 }
      );
    }

    let query = client
      .from("discovery_sources")
      .select("*")
      .eq("is_enabled", true);

    if (sourceId) {
      query = query.eq("id", sourceId);
    }

    const { data: sources, error: sourceError } = await query;

    if (sourceError) throw new Error(sourceError.message);

    if (!sources?.length) {
      return NextResponse.json({
        success: true,
        message: "لا توجد مصادر مفعّلة للبحث",
        resources_found: 0,
        sources_checked: 0,
        errors: [],
      });
    }

    const { data: run, error: runError } = await client
      .from("discovery_runs")
      .insert({
        source_id: sourceId,
        status: "running",
        resources_found: 0,
        started_at: new Date().toISOString(),
      })
      .select("id")
      .single();

    if (runError || !run) {
      throw new Error(runError?.message || "تعذر إنشاء سجل البحث");
    }

    runId = run.id;

    let totalFound = 0;
    let successfulSources = 0;
    const errors: string[] = [];

    for (const source of sources) {
      try {
        const { content, contentType } = await fetchSource(source.url);

        const items: ResourceItem[] =
          /xml|rss|atom/i.test(contentType) ||
          /<(rss|feed|rdf:RDF)\b/i.test(content)
            ? parseFeed(content)
            : parseHtml(content, source.url);

        let sourceFound = 0;

        for (const item of items) {
          let resourceUrl: URL;

          try {
            resourceUrl = new URL(item.link, source.url);
          } catch {
            continue;
          }

          if (
            resourceUrl.protocol !== "https:" ||
            resourceUrl.hostname !== new URL(source.url).hostname
          ) {
            continue;
          }

          const classification = classify(
            item.title,
            item.description
          );

          const { data: saved, error: saveError } = await client
            .from("discovered_resources")
            .upsert(
              {
                title: item.title,
                source_url: resourceUrl.href,
                description: item.description,
                file_url: item.fileUrl,
                platform: source.platform || "website",
                ...classification,
                published_at: validDate(item.published),
                rights_status: "pending",
                review_status: "pending",
              },
              {
                onConflict: "source_url",
                ignoreDuplicates: true,
              }
            )
            .select("id");

          if (saveError) {
            errors.push(`${source.name}: ${saveError.message}`);
          } else if (saved?.length) {
            sourceFound++;
            totalFound++;
          }
        }

        successfulSources++;

        await client
          .from("discovery_sources")
          .update({
            last_checked_at: new Date().toISOString(),
            last_found_at:
              sourceFound > 0
                ? new Date().toISOString()
                : source.last_found_at,
          })
          .eq("id", source.id);

      } catch (err) {
        errors.push(
          `${source.name}: ${
            err instanceof Error ? err.message : "خطأ غير معروف"
          }`
        );

        await client
          .from("discovery_sources")
          .update({
            last_checked_at: new Date().toISOString(),
          })
          .eq("id", source.id);
      }
    }

    const status =
      errors.length === 0
        ? "completed"
        : successfulSources === 0
          ? "failed"
          : "partial";

    await client
      .from("discovery_runs")
      .update({
        status,
        resources_found: totalFound,
        error_message: errors.length ? errors.join(" | ").slice(0, 5000) : null,
        finished_at: new Date().toISOString(),
      })
      .eq("id", runId);

    return NextResponse.json({
      success: successfulSources > 0,
      message:
        status === "completed"
          ? "اكتملت عملية البحث"
          : status === "partial"
            ? "اكتمل البحث جزئياً"
            : "فشل البحث في جميع المصادر",
      resources_found: totalFound,
      sources_checked: sources.length,
      sources_succeeded: successfulSources,
      errors,
    });

  } catch (err) {
    const message =
      err instanceof Error ? err.message : "حدث خطأ أثناء البحث";

    if (runId) {
      await client
        .from("discovery_runs")
        .update({
          status: "failed",
          error_message: message,
          finished_at: new Date().toISOString(),
        })
        .eq("id", runId);
    }

    return NextResponse.json(
      { success: false, message },
      { status: 500 }
    );
  }
}
