import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const db = createClient(url, key);

const SEARCH_ENGINES = [
  "https://www.google.com/search?q=",
  "https://www.bing.com/search?q=",
  "https://html.duckduckgo.com/html/?q=",
];

const QUERIES = [
  "مذكرات التعليم الابتدائي الجزائر PDF",
  "مذكرات التعليم المتوسط الجزائر PDF",
  "مذكرات التعليم الثانوي الجزائر PDF",
  "اختبارات الفصل الأول الجزائر PDF",
  "اختبارات الفصل الثاني الجزائر PDF",
  "مواضيع وحلول البكالوريا الجزائر PDF",
  "دروس الرياضيات الجزائر PDF",
  "دروس اللغة العربية الجزائر PDF",
  "دروس العلوم الطبيعية الجزائر PDF",
  "دروس الفيزياء الجزائر PDF",
  "التدرجات السنوية وزارة التربية الجزائر",
  "المناهج التعليمية الجزائر PDF",
  "التعليم التحضيري الجزائر موارد تربوية",
  "وثائق الأستاذ الجزائري",
];

async function isAdmin(request: NextRequest) {
  const token = request.headers
    .get("authorization")
    ?.replace(/^Bearer\s+/i, "");

  if (!token) return false;

  const auth = createClient(url, anon);
  const { data, error } = await auth.auth.getUser(token);

  if (error || !data.user) return false;

  const { data: profile } = await db
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .single();

  return profile?.role === "admin";
}

function decode(value: string) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function extractLinks(html: string) {
  const links = new Set<string>();

  const regex = /href=["'](https?:\/\/[^"' ]+)["']/gi;
  let match;

  while ((match = regex.exec(html)) !== null) {
    let link = decode(match[1]);

    if (
      !link.includes("google.com/search") &&
      !link.includes("bing.com/search") &&
      !link.includes("duckduckgo.com")
    ) {
      links.add(link);
    }
  }

  return [...links];
}

function getTitle(html: string) {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return match
    ? decode(match[1].replace(/<[^>]+>/g, "").trim())
    : "مورد تربوي مكتشف";
}

function classify(title: string, url: string) {
  const text = (title + " " + url).toLowerCase();

  if (text.includes("رياضيات")) return "الرياضيات";
  if (text.includes("فيزياء")) return "الفيزياء";
  if (text.includes("علوم")) return "العلوم الطبيعية";
  if (text.includes("عربية")) return "اللغة العربية";
  if (text.includes("فرنسية")) return "اللغة الفرنسية";

  return "غير مصنف";
}

async function searchWeb(query: string) {
  const results: string[] = [];

  for (const engine of SEARCH_ENGINES) {
    try {
      const response = await fetch(
        engine + encodeURIComponent(query),
        {
          headers: {
            "User-Agent": "Mozilla/5.0 EduDz Educational Research",
          },
          signal: AbortSignal.timeout(9000),
          cache: "no-store",
        }
      );

      if (!response.ok) continue;

      const html = await response.text();
      results.push(...extractLinks(html));

    } catch {
      continue;
    }
  }

  return [...new Set(results)];
}

export async function POST(request: NextRequest) {
  if (!(await isAdmin(request))) {
    return NextResponse.json(
      { error: "غير مصرح لك بتشغيل المحرك" },
      { status: 403 }
    );
  }

  const { data: sources } = await db
    .from("discovery_sources")
    .select("*")
    .eq("is_enabled", true);

  const allResults = [];
  let saved = 0;
  let failed = 0;

  for (const query of QUERIES) {
    const { data: run } = await db
      .from("discovery_runs")
      .insert({
        status: "running",
        resources_found: 0,
      })
      .select()
      .single();

    let found = 0;

    try {
      const links = await searchWeb(query);

      for (const link of links.slice(0, 20)) {
        if (!/^https:\/\//i.test(link)) continue;

        const title = link.split("/").pop()?.slice(0, 180)
          || "مورد تربوي مكتشف";

        const subject = classify(title, link);

        const { error } = await db
          .from("discovered_resources")
          .upsert(
            {
              title,
              source_url: link,
              platform: "web",
              subject,
              description: `اكتشفه EduDz Scout بواسطة البحث عن: ${query}`,
              rights_status: "pending",
              review_status: "pending",
            },
            {
              onConflict: "source_url",
              ignoreDuplicates: true,
            }
          );

        if (!error) {
          found++;
          saved++;
        }
      }

    } catch {
      failed++;
    }

    if (run?.id) {
      await db
        .from("discovery_runs")
        .update({
          status: "completed",
          resources_found: found,
          finished_at: new Date().toISOString(),
        })
        .eq("id", run.id);
    }

    allResults.push({
      query,
      resources_found: found,
    });
  }

  return NextResponse.json({
    success: true,
    message: "انتهت عملية البحث",
    queries_count: QUERIES.length,
    sources_registered: sources?.length || 0,
    resources_discovered: saved,
    failed_operations: failed,
    results: allResults,
  });
}
