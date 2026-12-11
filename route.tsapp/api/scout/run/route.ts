import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabase = createClient(supabaseUrl, serviceKey);

async function verifyAdmin(request: NextRequest) {
  const token = request.headers
    .get("authorization")
    ?.replace(/^Bearer\s+/i, "");

  if (!token) return false;

  const authClient = createClient(supabaseUrl, anonKey);
  const { data, error } = await authClient.auth.getUser(token);

  if (error || !data.user) return false;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .single();

  return profile?.role === "admin";
}

function getTag(xml: string, tag: string): string {
  const regex = new RegExp(
    `<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`,
    "i"
  );

  const match = xml.match(regex);

  return match?.[1]
    ?.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    ?.replace(/<[^>]+>/g, " ")
    ?.replace(/&amp;/g, "&")
    ?.replace(/&lt;/g, "<")
    ?.replace(/&gt;/g, ">")
    ?.replace(/&quot;/g, '"')
    ?.trim() || "";
}

function getLink(item: string): string {
  const atom = item.match(
    /<link[^>]+href=["']([^"']+)["']/i
  );

  if (atom) return atom[1];

  return getTag(item, "link");
}

export async function POST(request: NextRequest) {
  const isAdmin = await verifyAdmin(request);

  if (!isAdmin) {
    return NextResponse.json(
      { error: "غير مصرح لك بتشغيل محرك البحث" },
      { status: 403 }
    );
  }

  const { data: sources, error } = await supabase
    .from("discovery_sources")
    .select("*")
    .eq("is_enabled", true);

  if (error) {
    return NextResponse.json(
      { error: "تعذر قراءة مصادر البحث" },
      { status: 500 }
    );
  }

  const results = [];

  for (const source of sources || []) {
    const { data: run } = await supabase
      .from("discovery_runs")
      .insert({
        source_id: source.id,
        status: "running",
        resources_found: 0,
      })
      .select()
      .single();

    let found = 0;
    let status = "completed";
    let errorMessage = null;

    try {
      const feedUrl = source.url;

      if (!feedUrl || !/^https:\/\//i.test(feedUrl)) {
        throw new Error("المصدر لا يحتوي على رابط HTTPS صالح");
      }

      const response = await fetch(feedUrl, {
        headers: {
          Accept:
            "application/rss+xml, application/atom+xml, application/xml, text/xml",
          "User-Agent": "EduDz-Scout/1.0",
        },
        signal: AbortSignal.timeout(12000),
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error(`تعذر الوصول إلى المصدر: HTTP ${response.status}`);
      }

      const xml = await response.text();

      if (
        !xml.includes("<rss") &&
        !xml.includes("<feed") &&
        !xml.includes("<rdf:RDF")
      ) {
        throw new Error("الرابط ليس خلاصة RSS أو Atom معروفة");
      }

      const items = xml.match(
        /<(item|entry)(?:\s[^>]*)?>[\s\S]*?<\/\1>/gi
      ) || [];

      for (const item of items.slice(0, 30)) {
        const title =
          getTag(item, "title") || "مورد تربوي بدون عنوان";

        const link = getLink(item);

        if (!link || !/^https:\/\//i.test(link)) continue;

        const description =
          getTag(item, "description") ||
          getTag(item, "summary") ||
          getTag(item, "content");

        const published =
          getTag(item, "pubDate") ||
          getTag(item, "published") ||
          getTag(item, "updated");

        const { error: insertError } = await supabase
          .from("discovered_resources")
          .upsert(
            {
              title,
              source_url: link,
              description: description.slice(0, 3000),
              platform: source.platform || "web",
              published_at: published
                ? new Date(published).toISOString()
                : null,
              rights_status: "pending",
              review_status: "pending",
            },
            {
              onConflict: "source_url",
              ignoreDuplicates: true,
            }
          );

        if (!insertError) found++;
      }

      await supabase
        .from("discovery_sources")
        .update({
          last_checked_at: new Date().toISOString(),
          last_found_at: found > 0
            ? new Date().toISOString()
            : source.last_found_at,
        })
        .eq("id", source.id);

    } catch (err) {
      status = "failed";
      errorMessage =
        err instanceof Error ? err.message : "خطأ غير معروف";
    }

    if (run?.id) {
      await supabase
        .from("discovery_runs")
        .update({
          status,
          resources_found: found,
          error_message: errorMessage,
          finished_at: new Date().toISOString(),
        })
        .eq("id", run.id);
    }

    results.push({
      source: source.name,
      status,
      resources_found: found,
      error: errorMessage,
    });
  }

  return NextResponse.json({
    success: true,
    sources_checked: results.length,
    results,
  });
}
