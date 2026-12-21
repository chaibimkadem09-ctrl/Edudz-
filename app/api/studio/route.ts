import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import mammoth from "mammoth";
import pdf from "pdf-parse";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_TEXT_LENGTH = 30000;

export async function POST(request: NextRequest) {
  try {
    // التحقق من تسجيل الدخول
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

    // استقبال الملف والتعليمات
    const formData = await request.formData();

    const file = formData.get("file");
    const instructions = String(
      formData.get("instructions") || ""
    ).trim();

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "يرجى اختيار ملف." },
        { status: 400 }
      );
    }

    if (!instructions) {
      return NextResponse.json(
        { error: "يرجى كتابة تعليمات التعديل." },
        { status: 400 }
      );
    }

    if (instructions.length > 6000) {
      return NextResponse.json(
        { error: "تعليمات التعديل طويلة جداً." },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "حجم الملف غير مقبول. الحد الأقصى 10 ميغابايت." },
        { status: 400 }
      );
    }

    const extension = file.name.split(".").pop()?.toLowerCase();

    if (!["pdf", "docx"].includes(extension || "")) {
      return NextResponse.json(
        { error: "الصيغ المدعومة حالياً هي PDF وWord DOCX." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    let extractedText = "";

    // استخراج نص PDF
    if (extension === "pdf") {
      const result = await pdf(buffer);
      extractedText = result.text;
    }

    // استخراج نص Word
    if (extension === "docx") {
      const result = await mammoth.extractRawText({
        buffer,
      });

      extractedText = result.value;
    }

    extractedText = extractedText.trim();

    if (!extractedText) {
      return NextResponse.json(
        {
          error:
            "تعذر استخراج النص. قد يكون الملف مصوراً أو محمياً.",
        },
        { status: 422 }
      );
    }

    if (extractedText.length > MAX_TEXT_LENGTH) {
      return NextResponse.json(
        {
          error:
            "الملف كبير جداً للمعالجة في هذه المرحلة. يرجى استخدام ملف أقصر.",
        },
        { status: 413 }
      );
    }

    // إرسال المحتوى إلى الذكاء الاصطناعي
    const aiResponse = await fetch(
      "https://api.openai.com/v1/responses",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || "gpt-4.1",
          instructions: `
أنت مساعد تربوي متخصص في مراجعة وتحسين الوثائق التعليمية الجزائرية.

مهمتك تعديل الوثيقة وفق تعليمات المستخدم.

التزم بما يلي:
- حافظ على المعلومات الصحيحة الموجودة في الأصل.
- لا تختلق معلومات أو مراجع.
- صحح الأخطاء اللغوية والعلمية عند التأكد منها.
- احترم المستوى والمنهاج المحدد.
- حافظ على المعادلات والرموز والمصطلحات المهمة.
- لا تحذف محتوى مهماً دون طلب المستخدم.
- أخرج الوثيقة المعدلة كاملة ومنظمة.
- لا تضف مقدمة أو تعليقات خارج الوثيقة.

تعليمات المستخدم:
${instructions}
`,
          input: `
اسم الملف الأصلي: ${file.name}

محتوى الملف:

${extractedText}
`,
        }),
      }
    );

    const result = await aiResponse.json();

    if (!aiResponse.ok) {
      console.error("EduDz modification error:", result);

      return NextResponse.json(
        { error: "تعذر تعديل الملف بواسطة الذكاء الاصطناعي." },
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
        { error: "لم يتم استلام الوثيقة المعدلة." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      originalFileName: file.name,
      originalFormat: extension,
      content,
      message: "تم تحليل الملف وتعديله بنجاح.",
    });

  } catch (error) {
    console.error("EduDz file modification error:", error);

    return NextResponse.json(
      { error: "حدث خطأ أثناء معالجة الملف." },
      { status: 500 }
    );
  }
}
