import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 2 * 1024 * 1024;
const TIMEOUT = 12000;

function decode(value: string) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, n) =>
      String.fromCodePoint(parseInt(n, 16))
    )
    .replace(/&#(\d+);/g, (_, n) =>
      String.fromCodePoint(Number(n))
    );
}

function cleanText(value: string) {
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

function extractTag(block: string, tag: string) {
  const match = block.match(
    new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, "i")
  );

  return match ? decode(match[1].trim()) : "";
}

function parseFeed(xml: string) {
  const items = xml.match(/<(item|entry)\b[\s\S]*?<\/\1>/gi) || [];

  return items.map((item) => {
    const title = extractTag(item, "title");

    const linkTag = item.match(/<link\b[^>]*>/i);
    const linkAttribute = linkTag?.[0].match(/href=["']([^"']+)["']/i);

    const link =
      extractTag(item, "link") ||
      linkAttribute?.[1] ||
      extractTag(item, "guid") ||
      "";

    const description =
      extractTag(item, "description") ||
      extractTag(item, "summary") ||
      extractTag(item, "content") ||
      "";

    const published =
      extractTag(item, "pubDate") ||
      extractTag(item, "published") ||
      extractTag(item, "updated") ||
      "";

    return {
      title: cleanText(title),
      link: link.trim(),
      description: cleanText(description),
      published,
      fileUrl: null as string | null,
    };
  }).filter((item) => item.title && item.link);
}

function parseHtml(html: string, baseUrl: string) {
  const results: {
    title: string;
    link: string;
    description: string;
    published: string;
    fileUrl: string | null;
  }[] = [];

  const pageTitle =
    html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || "";

  const pageDescription =
    html.match(
      /<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i
    )?.[1] ||
    html.match(
      /<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i
    )?.[1] ||
    "";

  const base = new URL(baseUrl);

  const anchors = html.match(/<a\b[^>]*>[\s\S]*?<\/a>/gi) || [];

  for (const anchor of anchors) {
    const href =
      anchor.match(/\bhref=["']([^"']+)["']/i)?.[1] || "";

    const title = cleanText(anchor);

    if (!href || !title || title.length < 3) continue;

    let target: URL;

    try {
      target = new URL(href, base);
    } catch {
      continue;
    }

    if (!["http:", "https:"].includes(target.protocol)) continue;

    // لا نخرج إلى نطاقات أخرى
    if (target.hostname !== base.hostname) continue;

    // تجاهل الروابط غير التعليمية الشائعة
    if (
      /login|logout|register|share|facebook|twitter|instagram/i.test(
        target.href
      )
    ) {
      continue;
    }

    const isFile =
      /\.(pdf|doc|docx|ppt|pptx|xls|xlsx|odt|zip)(?:$|\?)/i.test(
        target.href
      );

    results.push({
      title,
      link: target.href,
      description: cleanText(pageDescription),
      published: "",
      fileUrl: isFile ? target.href : null,
    });
  }

  // حفظ عنوان الصفحة نفسها إذا لم نجد روابط موارد
  if (results.length === 0 && cleanText(pageTitle)) {
    results.push({
      title: cleanText(pageTitle),
      link: baseUrl,
      description: cleanText(pageDescription),
      published: "",
      fileUrl: null,
    });
  }

  return results;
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

function validDate(value: string) {
  if (!value) return null;

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? null
    : date.toISOString();
}

async function fetchSource(url: string) {
  const parsed = new URL(url);

  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("نوع الرابط غير مسموح");
  }

  const response = await fetch(url, {
    headers: {
      "User-Agent": "EduDz-Scout/1.1",
      "Accept":
        "application/rss+xml, application/atom+xml, application/xml, text/xml, text/html"
    },
    signal: AbortSignal.timeout(TIMEOUT),
    cache: "no-store",
    redirect: "manual",
  });

  if (response.status >= 300 && response.status < 400) {
    throw new Error("المصدر يعيد توجيهاً؛ يلزم التحقق من الرابط");
  }

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const contentType =
    response.headers.get("content-type") || "";

  if (
    !/xml|rss|atom|html|text\/plain/i.test(contentType)
  ) {
    throw new Error("نوع المحتوى غير مدعوم");
  }

  const length = Number(
    response.headers.get("content-length") || 0
  );

  if (length > MAX_BYTES) {
    throw new Error("حجم الصفحة يتجاوز الحد المسموح");
  }

  const text = await response.text();

  if (new TextEncoder().encode(text).length > MAX_BYTES) {
    throw new Error("حجم الصفحة يتجاوز الحد المسموح");
  }

  return {
    content: text,
    contentType,
  };
}

export async function GET() {
  return NextResponse.json({
    success: true,
    service: "EduDz Scout",
    status: "online",
    message: "محرك البحث متصل"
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
    const sourceId = body.source_id || null;

    let query = client
      .from("discovery_sources")
      .select("*")
      .eq("is_enabled", true);

    if (sourceId) {
      query = query.eq("id", sourceId);
    }

    const { data: sources, error: sourceError } = await query;

    if (sourceError) {
      throw new Error(sourceError.message);
    }

    const { data: run, error: runError } = await client
      .from("discovery_runs")
      .insert({
        source_id: sourceId,
        status: "running",
        resources_found: 0,
        started_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (runError) {
      throw new Error(runError.message);
    }

    runId = run.id;

    let totalFound = 0;
    const errors: string[] = [];

    for (const source of sources || []) {
      try {
        const { content, contentType } =
          await fetchSource(source.url);

        let items = [];

        if (
          /xml|rss|atom/i.test(contentType) ||
          /<(rss|feed|rdf:RDF)\b/i.test(content)
        ) {
          items = parseFeed(content);
        } else {
          items = parseHtml(content, source.url);
        }

        let sourceFound = 0;

        for (const item of items) {
          let resourceUrl: string;

          try {
            resourceUrl = new URL(item.link, source.url).href;
          } catch {
            continue;
          }

          const { data: saved, error: saveError } = await client
            .from("discovered_resources")
            .upsert({
              title: item.title,
              source_url: resourceUrl,
              description: item.description,
              file_url: item.fileUrl,
              platform: source.platform || "website",
              published_at: validDate(item.published),
              rights_status: "pending",
              review_status: "pending"
            }, {
              onConflict: "source_url",
              ignoreDuplicates: true
            })
            .select("id");

          if (saveError) {
            errors.push(
              `${source.name}: ${saveError.message}`
            );
          } else if (saved && saved.length > 0) {
            sourceFound++;
            totalFound++;
          }
        }

        await client
          .from("discovery_sources")
          .update({
            last_checked_at: new Date().toISOString(),
            last_found_at: sourceFound > 0
              ? new Date().toISOString()
              : source.last_found_at
          })
          .eq("id", source.id);

      } catch (err) {
        errors.push(
          `${source.name}: ${
            err instanceof Error
              ? err.message
              : "خطأ غير معروف"
          }`
        );
      }
    }

    await client
      .from("discovery_runs")
      .update({
        status: "completed",
        resources_found: totalFound,
        error_message: errors.length
          ? errors.join(" | ")
          : null,
        finished_at: new Date().toISOString()
      })
      .eq("id", runId);

    return NextResponse.json({
      success: true,
      message: "اكتملت عملية البحث",
      resources_found: totalFound,
      sources_checked: sources?.length || 0,
      errors
    });

  } catch (err) {
    const message = err instanceof Error
      ? err.message
      : "حدث خطأ أثناء البحث";

    if (runId) {
      await client
        .from("discovery_runs")
        .update({
          status: "failed",
          error_message: message,
          finished_at: new Date().toISOString()
        })
        .eq("id", runId);
    }

    return NextResponse.json(
      { success: false, message },
      { status: 500 }
    );
  }
}
