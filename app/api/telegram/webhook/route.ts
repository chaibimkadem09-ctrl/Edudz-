import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

type TelegramUser = {
  id: number;
  username?: string;
  first_name?: string;
};

type TelegramChat = {
  id: number;
  type: string;
  title?: string;
  username?: string;
};

type TelegramFile = {
  file_id: string;
  file_unique_id: string;
  file_name?: string;
  mime_type?: string;
  file_size?: number;
};

type TelegramMessage = {
  message_id: number;
  date: number;
  chat: TelegramChat;
  from?: TelegramUser;
  text?: string;
  caption?: string;
  document?: TelegramFile;
  audio?: TelegramFile;
  video?: TelegramFile;
  animation?: TelegramFile;
  photo?: TelegramFile[];
};

type TelegramUpdate = {
  update_id: number;
  message?: TelegramMessage;
  channel_post?: TelegramMessage;
};

function cleanText(value: string): string {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 3000);
}

function extractUrl(text: string): string | null {
  const match = text.match(/https?:\/\/[^\s<>"']+/i);
  if (!match) return null;

  const cleaned = match[0].replace(/[),.!؟،]+$/g, "");

  try {
    const url = new URL(cleaned);
    if (url.protocol !== "https:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

function classify(title: string, description: string) {
  const text = `${title} ${description}`.toLowerCase();

  let stage: string | null = null;
  let level: string | null = null;
  let subject: string | null = null;
  let resourceType: string | null = null;

  if (/تحضيري|التحضيري/.test(text)) {
    stage = "التحضيري";
  } else if (/ابتدائي|الابتدائي/.test(text)) {
    stage = "الابتدائي";
  } else if (/متوسط|المتوسط/.test(text)) {
    stage = "المتوسط";
  } else if (/ثانوي|الثانوي|بكالوريا|باك/.test(text)) {
    stage = "الثانوي";
  }

  const levels = [
    ["السنة الأولى", /السنة الأولى|1as|1am|1ap/],
    ["السنة الثانية", /السنة الثانية|2as|2am|2ap/],
    ["السنة الثالثة", /السنة الثالثة|3as|3am|3ap/],
    ["السنة الرابعة", /السنة الرابعة|4am|4ap/],
    ["السنة الخامسة", /السنة الخامسة|5ap/],
  ] as const;

  for (const [name, pattern] of levels) {
    if (pattern.test(text)) {
      level = name;
      break;
    }
  }

  const subjects = [
    ["الرياضيات", /رياضيات|mathématiques|mathematics|math/],
    ["العلوم الطبيعية", /علوم الطبيعة|علوم طبيعية|sciences naturelles/],
    ["الفيزياء", /فيزياء|physique|physics/],
    ["اللغة العربية", /اللغة العربية|عربية|arabe/],
    ["اللغة الفرنسية", /اللغة الفرنسية|فرنسية|français/],
    ["اللغة الإنجليزية", /اللغة الإنجليزية|انجليزية|anglais/],
    ["التاريخ والجغرافيا", /تاريخ|جغرافيا|histoire|géographie/],
    ["الفلسفة", /فلسفة|philosophie/],
    ["العلوم الإسلامية", /علوم إسلامية|التربية الإسلامية/],
    ["الإعلام الآلي", /إعلام آلي|informatique/],
    ["التسيير والاقتصاد", /تسيير|اقتصاد|gestion|économie/],
  ] as const;

  for (const [name, pattern] of subjects) {
    if (pattern.test(text)) {
      subject = name;
      break;
    }
  }

  if (/اختبار|فرض|امتحان|موضوع/.test(text)) {
    resourceType = "اختبار";
  } else if (/تمارين|تطبيقات/.test(text)) {
    resourceType = "تمارين";
  } else if (/مذكرة|تحضير درس/.test(text)) {
    resourceType = "مذكرة";
  } else if (/درس|ملخص/.test(text)) {
    resourceType = "درس";
  } else if (/تصحيح|حل مفصل|الحل/.test(text)) {
    resourceType = "حل";
  }

  return {
    stage,
    level,
    subject,
    resource_type: resourceType,
  };
}

function getMessageUrl(message: TelegramMessage): string | null {
  const chat = message.chat;

  if (chat.username && chat.type !== "private") {
    return `https://t.me/${chat.username}/${message.message_id}`;
  }

  const chatId = String(chat.id);

  if (chatId.startsWith("-100")) {
    return `https://t.me/c/${chatId.replace("-100", "")}/${message.message_id}`;
  }

  return null;
}

function getAttachment(message: TelegramMessage) {
  if (message.document) {
    return { file: message.document, type: "document" };
  }

  if (message.audio) {
    return { file: message.audio, type: "audio" };
  }

  if (message.video) {
    return { file: message.video, type: "video" };
  }

  if (message.animation) {
    return { file: message.animation, type: "animation" };
  }

  if (message.photo?.length) {
    return {
      file: message.photo[message.photo.length - 1],
      type: "photo",
    };
  }

  return null;
}

function getFileName(file: TelegramFile, type: string): string {
  if (file.file_name) return file.file_name;

  const extensions: Record<string, string> = {
    photo: "jpg",
    video: "mp4",
    audio: "audio",
    animation: "gif",
    document: "file",
  };

  return `${file.file_unique_id}.${extensions[type] || "file"}`;
}

export async function GET() {
  return NextResponse.json({
    success: true,
    service: "EduDz Telegram Webhook",
    status: "online",
  });
}

export async function POST(request: NextRequest) {
  try {
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const webhookSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!botToken || !webhookSecret || !supabaseUrl || !serviceKey) {
      return NextResponse.json(
        { success: false, message: "إعدادات Telegram أو Supabase غير مكتملة" },
        { status: 500 }
      );
    }

    const receivedSecret = request.headers.get(
      "x-telegram-bot-api-secret-token"
    );

    if (receivedSecret !== webhookSecret) {
      return NextResponse.json(
        { success: false, message: "طلب غير مصرح به" },
        { status: 401 }
      );
    }

    const update = (await request.json()) as TelegramUpdate;
    const message = update.channel_post || update.message;

    if (!message || !message.chat) {
      return NextResponse.json({ success: true, ignored: true });
    }

    const rawText = message.caption || message.text || "";

    // تجاهل أوامر البوت مثل /start و /help
    if (/^\/[a-z0-9_]+(?:@\w+)?(?:\s|$)/i.test(rawText.trim())) {
      return NextResponse.json({
        success: true,
        ignored: true,
        reason: "bot_command",
      });
    }

    const attachment = getAttachment(message);
    const text = cleanText(rawText);
    const submittedUrl = extractUrl(text);

    if (!text && !attachment) {
      return NextResponse.json({ success: true, ignored: true });
    }

    // إذا أرسل المستخدم رابط منشور، نحفظ الرابط الأصلي
    // ولا نحفظ رابط المحادثة الخاصة مع البوت.
    const sourceUrl = submittedUrl || getMessageUrl(message);

    if (!sourceUrl) {
      return NextResponse.json({
        success: true,
        ignored: true,
        reason: "no_public_source_url",
      });
    }

    const titleText = cleanText(
      text.replace(/https?:\/\/[^\s<>"']+/gi, "")
    );

    const title =
      attachment?.file.file_name ||
      titleText.slice(0, 180) ||
      "منشور Telegram";

    const description = [
      titleText,
      submittedUrl ? `رابط المنشور: ${submittedUrl}` : "",
      message.chat.title ? `القناة: ${message.chat.title}` : "",
      message.from?.username ? `الناشر: @${message.from.username}` : "",
    ]
      .filter(Boolean)
      .join(" | ")
      .slice(0, 3000);

    const classification = classify(title, description);

    const supabase = createClient(supabaseUrl, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const file = attachment?.file;

    const resource = {
      title,
      source_url: sourceUrl,
      description,
      file_url: null,
      platform: "telegram",
      ...classification,
      published_at: new Date(message.date * 1000).toISOString(),
      rights_status: "pending",
      review_status: "pending",
      external_file_id: file?.file_id || null,
      external_file_name: file
        ? getFileName(file, attachment!.type)
        : null,
      external_file_type: attachment?.type || null,
    };

    const { error } = await supabase
      .from("discovered_resources")
      .upsert(resource, {
        onConflict: "source_url",
        ignoreDuplicates: false,
      });

    if (error) {
      console.error("EduDz Telegram:", error.message);

      return NextResponse.json(
        { success: false, message: "تعذر حفظ المورد" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      saved: true,
      platform: "telegram",
      source_url: sourceUrl,
    });
  } catch (error) {
    console.error(
      "EduDz Telegram Webhook:",
      error instanceof Error ? error.message : "Unknown error"
    );

    return NextResponse.json(
      {
        success: false,
        message: "حدث خطأ أثناء معالجة تحديث Telegram",
      },
      { status: 500 }
    );
  }
}
