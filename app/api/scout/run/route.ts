import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function decode(value: string) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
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
      title: title.replace(/<[^>]*>/g, "").trim(),
      link: link.trim(),
      description: description.replace(/<[^>]*>/g, "").trim(),
      published,
    };
  }).filter((item) => item.title && item.link);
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
        const response = await fetch(source.url, {
          headers: {
            "User-Agent": "EduDz-Scout/1.0",
            "Accept": "application/rss+xml, application/atom+xml, application/xml, text/xml"
          },
          signal: AbortSignal.timeout(12000),
          cache: "no-store"
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const xml = await response.text();

        if (!/<(rss|feed|rdf:RDF)\b/i.test(xml)) {
          continue;
        }

        const items = parseFeed(xml);

        for (const item of items) {
          const { error: saveError } = await client
            .from("discovered_resources")
            .upsert({
              title: item.title,
              source_url: item.link,
              description: item.description,
              platform: source.platform || "website",
              published_at: item.published
                ? new Date(item.published).toISOString()
                : null,
              rights_status: "pending",
              review_status: "pending"
            }, {
              onConflict: "source_url",
              ignoreDuplicates: true
            });

          if (saveError) {
            errors.push(`${source.name}: ${saveError.message}`);
          } else {
            totalFound++;
          }
        }

        await client
          .from("discovery_sources")
          .update({
            last_checked_at: new Date().toISOString(),
            last_found_at: totalFound > 0
              ? new Date().toISOString()
              : source.last_found_at
          })
          .eq("id", source.id);

      } catch (err) {
        errors.push(
          `${source.name}: ${
            err instanceof Error ? err.message : "خطأ غير معروف"
          }`
        );
      }
    }

    await client
      .from("discovery_runs")
      .update({
        status: "completed",
        resources_found: totalFound,
        error_message: errors.length ? errors.join(" | ") : null,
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
