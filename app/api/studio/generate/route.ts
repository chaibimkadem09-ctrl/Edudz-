import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    // التحقق من تسجيل دخول المستخدم
    const authHeader = request.headers.get("authorization");
    const token = authHeader?.replace(/^Bearer\s+/i, "");

    if (!token) {
      return NextResponse.json(
        { error: "يرجى تسجيل الدخول أولاً." },
        { status: 401 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const openaiKey = process.env.OPENAI_API_KEY;

    if (!supabaseUrl || !anonKey || !openaiKey) {
      return NextResponse.json(
        { error: "إعدادات الخادم غير مكتملة." },
        { status: 500 }
      );
    }

    const supabase = createClient(supabaseUrl, anonKey, {
      global: {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    });

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json(
        { error: "انتهت جلسة الدخول. يرجى تسجيل الدخول مجدداً." },
        { status: 401 }
      );
    }

    const body = await request.json();

    const { type, stage, level, subject, difficulty, prompt } = body;

    if (!type || !stage || !level || !subject || !prompt?.trim()) {
      return NextResponse.json(
        { error: "يرجى إكمال جميع المعلومات المطلوبة." },
        { status: 400 }
      );
    }

    if (String(prompt).length > 6000) {
      return NextResponse.json(
        { error: "الطلب طويل جداً. يرجى اختصاره." },
        { status: 400 }
      );
    }

    const instructions = `
أنت المساعد التربوي الرسمي لمنصة EduDz الجزائرية.

مهمتك إعداد وثائق تربوية احترافية للمعلمين والأساتذة في الجزائر.

التزم بما يلي:
- اللغة العربية السليمة والواضحة.
- احترام المنهاج والمستوى الدراسي المحدد.
- تنظيم الوثيقة بعناوين وفقرات واضحة.
- استعمال المصطلحات التربوية المناسبة.
- تقديم محتوى أصلي ودقيق.
- عدم اختلاق مراجع أو نسب معلومات إلى الوزارة دون تحقق.
- إذا كانت هناك معلومة منهجية غير مؤكدة، وضح ذلك.
- في الرياضيات، تحقق من صحة العمليات والحلول.
- اجعل الوثيقة قابلة للتحرير والطباعة.
- لا تكتف بعرض أفكار عامة، بل أنشئ الوثيقة المطلوبة كاملة.

بيانات الوثيقة:
نوع الوثيقة: ${type}
الطور: ${stage}
المستوى: ${level}
المادة: ${subject}
مستوى الصعوبة: ${difficulty || "متوسط"}

طلب الأستاذ:
${prompt}
`;

    const aiResponse = await fetch(
      "https://api.openai.com/v1/responses",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-6.2-astra",
          instructions,
          input: "أنشئ الوثيقة التربوية المطلوبة كاملة ومنظمة.",
        }),
      }
    );

    const result = await aiResponse.json();

    if (!aiResponse.ok) {
      console.error("EduDz AI error:", result);

      return NextResponse.json(
        { error: "تعذر إنشاء الوثيقة. تحقق من إعدادات خدمة الذكاء الاصطناعي." },
        { status: 502 }
      );
    }

    const content =
      result.output_text ||
      result.output
        ?.flatMap((item: any) => item.content || [])
        ?.filter((item: any) => item.type === "output_text")
        ?.map((item: any) => item.text)
        ?.join("\n");

    if (!content) {
      return NextResponse.json(
        { error: "لم يتم استلام محتوى من خدمة الذكاء الاصطناعي." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      content,
      type,
      stage,
      level,
      subject,
    });

  } catch (error) {
    console.error("EduDz Studio error:", error);

    return NextResponse.json(
      { error: "حدث خطأ أثناء معالجة الطلب." },
      { status: 500 }
    );
  }
        }
