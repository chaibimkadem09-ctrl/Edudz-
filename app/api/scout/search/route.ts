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

  if (!tavilyResponse.ok) {
  const errorText = await tavilyResponse.text();

  let errorMessage = "لم يتمكن محرك البحث من تنفيذ الطلب.";

  try {
    const errorData = JSON.parse(errorText);
    errorMessage =
      errorData.detail ||
      errorData.message ||
      errorData.error ||
      errorMessage;
  } catch {
    // نستخدم الرسالة الافتراضية إذا لم تكن الاستجابة JSON
  }

  throw new Error(
    `خطأ محرك البحث (${tavilyResponse.status}): ${String(errorMessage).slice(0, 300)}`
  );
}

  return {
    user: data.user,
    profile,
    adminClient,
    tavilyKey,
  };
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
    ]
      .filter(Boolean)
      .join(" ");

    const tavilyResponse = await fetch(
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

    if (!tavilyResponse.ok) {
  const errorText = await tavilyResponse.text();

  console.error("Tavily API error:", tavilyResponse.status, errorText);

  throw new Error(
    `خطأ محرك البحث (${tavilyResponse.status}): ${errorText.slice(0, 300)}`
  );
    }

    const searchData = await tavilyResponse.json();

    const results = (searchData.results || [])
      .filter((item: any) => item.url && item.title)
      .map((item: any) => ({
        title: String(item.title).slice(0, 500),
        url: String(item.url),
        content: String(item.content || "").slice(0, 5000),
        score: Number(item.score || 0),
      }));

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
        throw new Error(
          "تم البحث، لكن تعذر حفظ النتائج: " + saveError.message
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
      message: "اكتمل البحث وحُفظت الروابط الجديدة.",
    });

  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "حدث خطأ أثناء البحث.",
      },
      { status: 500 }
    );
  }
}
