import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const token = request.headers
      .get("authorization")
      ?.replace(/^Bearer\s+/i, "");

    if (!token) {
      return NextResponse.json(
        { success: false, message: "يرجى تسجيل الدخول أولاً" },
        { status: 401 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const tavilyKey = process.env.TAVILY_API_KEY;

    if (!supabaseUrl || !anonKey || !tavilyKey) {
      return NextResponse.json(
        { success: false, message: "إعدادات البحث غير مكتملة" },
        { status: 500 }
      );
    }

    const supabase = createClient(supabaseUrl, anonKey);

    const { data: userData, error: authError } =
      await supabase.auth.getUser(token);

    if (authError || !userData.user) {
      return NextResponse.json(
        { success: false, message: "جلسة الدخول غير صالحة" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const searchQuery = String(body.query || "").trim();

    if (searchQuery.length < 3 || searchQuery.length > 500) {
      return NextResponse.json(
        { success: false, message: "أدخل عبارة بحث بين 3 و500 حرف" },
        { status: 400 }
      );
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("stage, subject")
      .eq("id", userData.user.id)
      .maybeSingle();

    const contextualQuery = [
      searchQuery,
      profile?.stage ? `الطور: ${profile.stage}` : "",
      profile?.subject ? `المادة: ${profile.subject}` : "",
      "التعليم في الجزائر"
    ].filter(Boolean).join(" ");

    const response = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        api_key: tavilyKey,
        query: contextualQuery,
        search_depth: "advanced",
        topic: "general",
        max_results: 10,
        include_answer: false,
        include_raw_content: false
      }),
      signal: AbortSignal.timeout(30000)
    });

    if (!response.ok) {
      return NextResponse.json(
        { success: false, message: "تعذر الاتصال بخدمة البحث" },
        { status: 502 }
      );
    }

    const searchData = await response.json();

    const results = (searchData.results || []).map((item: any) => ({
      title: item.title,
      url: item.url,
      content: item.content,
      score: item.score
    }));

    return NextResponse.json({
      success: true,
      query: searchQuery,
      total: results.length,
      results
    });

  } catch (error) {
    console.error("EduDz Scout Search:", error);

    return NextResponse.json(
      { success: false, message: "حدث خطأ أثناء تنفيذ البحث" },
      { status: 500 }
    );
  }
        }
