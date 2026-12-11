import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    return NextResponse.json(
      { success: false, message: "إعدادات الخادم غير مكتملة" },
      { status: 500 }
    );
  }

  const supabase = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const { error } = await supabase
    .from("discovery_sources")
    .select("id")
    .limit(1);

  if (error) {
    return NextResponse.json(
      { success: false, message: "تعذر الاتصال بقاعدة البيانات" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    success: true,
    message: "EduDz Scout متصل بقاعدة البيانات",
  });
}
