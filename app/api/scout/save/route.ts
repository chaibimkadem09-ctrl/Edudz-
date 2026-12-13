import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error("إعدادات قاعدة البيانات غير مكتملة.");
  }

  return createClient(url, serviceKey);
}

function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function isEducational(title: string, description: string): boolean {
  const text = `${title} ${description}`.toLowerCase();

  const educationalTerms = [
    "درس", "تمرين", "تمارين", "اختبار", "فرض",
    "موضوع", "حل", "تصحيح", "منهاج", "تعليم",
    "رياضيات", "فيزياء", "علوم", "لغة",
    "مذكرة", "بيداغوجيا", "برنامج", "تربية",
    "education", "lesson", "exercise", "exam",
    "school", "curriculum", "mathematics"
  ];

  return educationalTerms.some(term => text.includes(term));
}

export async function POST(request: NextRequest) {
  try {
    const adminClient = getAdminClient();
    const body = await request.json();

    const results = Array.isArray(body.results) ? body.results : [];

    if (results.length === 0) {
      return NextResponse.json({
        success: true,
        saved: 0,
        rejected: 0,
        message: "لا توجد نتائج لحفظها."
      });
    }

    const accepted: any[] = [];
    let rejected = 0;

    for (const item of results) {
      const title = String(item.title || "").trim();
      const sourceUrl = String(item.url || item.source_url || "").trim();
      const description = String(item.content || item.description || "").trim();

      if (
        !title ||
        title.length < 4 ||
        !isValidHttpUrl(sourceUrl) ||
        !isEducational(title, description)
      ) {
        rejected++;
        continue;
      }

      let hostname = "";

      try {
        hostname = new URL(sourceUrl).hostname;
      } catch {
        rejected++;
        continue;
      }

      accepted.push({
        title: title.slice(0, 500),
        source_url: sourceUrl,
        description: description.slice(0, 5000),
        platform: hostname,
        stage: body.stage || null,
        level: body.level || null,
        subject: body.subject || null,
        resource_type: body.task || "مورد تعليمي",
        rights_status: "pending",
        review_status: "accepted"
      });
    }

    if (accepted.length === 0) {
      return NextResponse.json({
        success: true,
        saved: 0,
        rejected,
        message: "لم نعثر على موارد تعليمية مستوفية للشروط."
      });
    }

    const { data, error } = await adminClient
      .from("discovered_resources")
      .upsert(accepted, {
        onConflict: "source_url",
        ignoreDuplicates: true
      })
      .select("id");

    if (error) {
      console.error("EduDz save error:", error.message);

      return NextResponse.json({
        success: false,
        message: "تعذر حفظ الموارد في قاعدة البيانات."
      }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      saved: data?.length || 0,
      rejected,
      message: "اكتمل فحص الموارد وحفظ المقبول منها."
    });

  } catch (error) {
    console.error("EduDz save error:", error);

    return NextResponse.json({
      success: false,
      message: "حدث خطأ أثناء معالجة الموارد."
    }, { status: 500 });
  }
}
