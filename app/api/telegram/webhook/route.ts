import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const BUCKET = "educational-resources";
const MAX_FILE_SIZE = 15 * 1024 * 1024;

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
  chat: {
    id: number;
    type: string;
    title?: string;
    username?: string;
  };
  from?: {
    id: number;
    username?: string;
    first_name?: string;
  };
  text?: string;
  caption?: string;
  document?: TelegramFile;
  audio?: TelegramFile;
  voice?: TelegramFile;
  video?: TelegramFile;
  animation?: TelegramFile;
  photo?: TelegramFile[];
};

type TelegramUpdate = {
  update_id: number;
  message?: TelegramMessage;
  channel_post?: TelegramMessage;
  edited_channel_post?: TelegramMessage;
};

function cleanText(value: string): string {
  return value
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 3000);
}

function extractUrl(text: string): string | null {
  const match = text.match(/https?:\/\/[^\s<>"']+/i);

  if (!match) return null;

  const value = match[0].replace(/[),.!؟،]+$/g, "");

  try {
    const url = new URL(value);

    if (
      url.protocol !== "https:" ||
      ![
        "t.me",
        "www.t.me",
        "telegram.me",
        "www.telegram.me",
      ].includes(url.hostname)
    ) {
      return null;
    }

    return url.toString();
  } catch {
    return null;
  }
}

function extractMeta(
  html: string,
  property: string
): string | null {
  const escaped = property.replace(
    /[.*+?^${}()|[\]\\]/g,
    "\\$&"
  );

  const patterns = [
    new RegExp(
      `<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']*)["']`,
      "i"
    ),
    new RegExp(
      `<meta[^>]+content=["']([^"']*)["'][^>]+(?:property|name)=["']${escaped}["']`,
      "i"
    ),
  ];

  for (const pattern of patterns) {
    const match = html.match(pattern);

    if (match?.[1]) {
      return cleanText(match[1]);
    }
  }

  return null;
}

async function getPublicTelegramContent(url: string) {
  try {
    const parsed = new URL(url);

    if (
      ![
        "t.me",
        "www.t.me",
        "telegram.me",
        "www.telegram.me",
      ].includes(parsed.hostname) ||
      /\/c\//.test(parsed.pathname)
    ) {
      return {
        title: null,
        description: null,
      };
    }

    const response = await fetch(url, {
      redirect: "error",
      signal: AbortSignal.timeout(8000),
      headers: {
        "User-Agent": "Mozilla/5.0 EduDz Scout",
      },
    });

    if (!response.ok) {
      return {
        title: null,
        description: null,
      };
    }

    const html = (await response.text()).slice(0, 500000);

    return {
      title:
        extractMeta(html, "og:title") ||
        extractMeta(html, "twitter:title"),

      description:
        extractMeta(html, "og:description") ||
        extractMeta(html, "description") ||
        extractMeta(html, "twitter:description"),
    };
  } catch {
    return {
      title: null,
      description: null,
    };
  }
}

function classify(title: string, description: string) {
  const text = `${title} ${description}`.toLowerCase();

  let stage: string | null = null;
  let level: string | null = null;
  let subject: string | null = null;
  let resourceType: string | null = null;

  if (/تحضيري|التحضيري|préparatoire/.test(text)) {
    stage = "التحضيري";
  } else if (/ابتدائي|الابتدائي|primaire/.test(text)) {
    stage = "الابتدائي";
  } else if (/متوسط|المتوسط|moyen/.test(text)) {
    stage = "المتوسط";
  } else if (
    /ثانوي|الثانوي|بكالوريا|باك|secondaire|terminale/.test(text)
  ) {
    stage = "الثانوي";
  }

  const levels: [string, RegExp][] = [
    ["السنة الأولى", /السنة الأولى|1\s*(?:as|am|ap)|1ère année|première année/i],
    ["السنة الثانية", /السنة الثانية|2\s*(?:as|am|ap)|2ème année|deuxième année/i],
    ["السنة الثالثة", /السنة الثالثة|3\s*(?:as|am|ap)|3ème année|troisième année/i],
    ["السنة الرابعة", /السنة الرابعة|4\s*(?:am|ap)|4ème année|quatrième année/i],
    ["السنة الخامسة", /السنة الخامسة|5\s*ap|5ème année|cinquième année/i],
  ];

  for (const [name, pattern] of levels) {
    if (pattern.test(text)) {
      level = name;
      break;
    }
  }

  const subjects: [string, RegExp][] = [
    ["الرياضيات", /رياضيات|mathématiques|mathematics|\bmath\b/i],
    ["العلوم الطبيعية", /علوم الطبيعة|علوم طبيعية|sciences naturelles|svt/i],
    ["الفيزياء", /فيزياء|physique|physics/i],
    ["اللغة العربية", /اللغة العربية|عربية|arabe/i],
    ["اللغة الفرنسية", /اللغة الفرنسية|فرنسية|français/i],
    ["اللغة الإنجليزية", /اللغة الإنجليزية|انجليزية|anglais/i],
    ["التاريخ والجغرافيا", /تاريخ|جغرافيا|histoire|géographie/i],
    ["الفلسفة", /فلسفة|philosophie/i],
    ["العلوم الإسلامية", /علوم إسلامية|التربية الإسلامية|sciences islamiques/i],
    ["الإعلام الآلي", /إعلام آلي|informatique/i],
    ["التسيير والاقتصاد", /تسيير|اقتصاد|gestion|économie/i],
    ["التربية المدنية", /تربية مدنية|éducation civique/i],
    ["التربية الفنية", /تربية فنية|éducation artistique/i],
    ["التربية البدنية", /تربية بدنية|éducation physique/i],
  ];

  for (const [name, pattern] of subjects) {
    if (pattern.test(text)) {
      subject = name;
      break;
    }
  }

  if (
    /اختبار|فرض|امتحان|موضوع|اختبارات|فروض|examen|devoir|composition/i.test(
      text
    )
  ) {
    resourceType = "اختبار";
  } else if (/تمارين|تطبيقات|سلسلة|exercices|série/i.test(text)) {
    resourceType = "تمارين";
  } else if (/مذكرة|تحضير درس|fiche pédagogique/i.test(text)) {
    resourceType = "مذكرة";
  } else if (/تصحيح|حل مفصل|الحل|corrigé|correction/i.test(text)) {
    resourceType = "حل";
  } else if (/درس|ملخص|cours|résumé|leçon/i.test(text)) {
    resourceType = "درس";
  } else if (/كتاب|مطبوعة|manuel|livre/i.test(text)) {
    resourceType = "كتاب";
  } else if (/وثيقة|ملف|document|fichier/i.test(text)) {
    resourceType = "ملف";
  }

  return {
    stage,
    level,
    subject,
    resource_type: resourceType,
  };
}

function getMessageUrl(
  message: TelegramMessage
): string | null {
  const chat = message.chat;

  if (chat.username && chat.type !== "private") {
    return `https://t.me/${chat.username}/${message.message_id}`;
  }

  const chatId = String(chat.id);

  if (chatId.startsWith("-100")) {
    return `https://t.me/c/${chatId.slice(4)}/${message.message_id}`;
  }

  if (chat.type === "private") {
    return `telegram://private/${chatId}/${message.message_id}`;
  }

  return null;
}

function getAttachment(message: TelegramMessage) {
  if (message.document) {
    return {
      file: message.document,
      type: "document",
    };
  }

  if (message.audio) {
    return {
      file: message.audio,
      type: "audio",
    };
  }

  if (message.voice) {
    return {
      file: message.voice,
      type: "voice",
    };
  }

  if (message.video) {
    return {
      file: message.video,
      type: "video",
    };
  }

  if (message.animation) {
    return {
      file: message.animation,
      type: "animation",
    };
  }

  if (message.photo?.length) {
    return {
      file: message.photo[message.photo.length - 1],
      type: "photo",
    };
  }

  return null;
}

function getFileName(
  file: TelegramFile,
  type: string
): string {
  if (file.file_name) {
    return file.file_name
      .replace(/[^\p{L}\p{N}._-]/gu, "_")
      .slice(0, 150);
  }

  const extensions: Record<string, string> = {
    photo: "jpg",
    video: "mp4",
    audio: "mp3",
    voice: "ogg",
    animation: "gif",
    document: "file",
  };

  return `${file.file_unique_id}.${extensions[type] || "file"}`;
}

async function downloadAndStoreFile(
  botToken: string,
  supabase: any,
  file: TelegramFile,
  type: string
): Promise<{
  url: string;
  name: string;
  mimeType: string;
} | null> {
  try {
    if (
      file.file_size &&
      file.file_size > MAX_FILE_SIZE
    ) {
      console.warn("EduDz Telegram: file exceeds allowed size");
      return null;
    }

    const infoResponse = await fetch(
      `https://api.telegram.org/bot${botToken}/getFile?file_id=${encodeURIComponent(
        file.file_id
      )}`,
      {
        signal: AbortSignal.timeout(10000),
      }
    );

    if (!infoResponse.ok) {
      console.error("EduDz Telegram: getFile request failed");
      return null;
    }

    const info = await infoResponse.json();

    if (!info.ok || !info.result?.file_path) {
      console.error("EduDz Telegram: invalid file information");
      return null;
    }

    const filePath = String(info.result.file_path);

    if (
      filePath.startsWith("/") ||
      filePath.includes("..")
    ) {
      return null;
    }

    const downloadUrl =
      `https://api.telegram.org/file/bot${botToken}/${filePath}`;

    const fileResponse = await fetch(downloadUrl, {
      signal: AbortSignal.timeout(20000),
    });

    if (!fileResponse.ok) {
      console.error("EduDz Telegram: file download failed");
      return null;
    }

    const contentLength = Number(
      fileResponse.headers.get("content-length") || 0
    );

    if (contentLength > MAX_FILE_SIZE) {
      console.warn("EduDz Telegram: downloaded file too large");
      return null;
    }

    const buffer = Buffer.from(
      await fileResponse.arrayBuffer()
    );

    if (
      !buffer.length ||
      buffer.length > MAX_FILE_SIZE
    ) {
      return null;
    }

    const fileName = getFileName(file, type);

    const mimeType =
      file.mime_type ||
      fileResponse.headers.get("content-type") ||
      "application/octet-stream";

    const extension = fileName.includes(".")
      ? fileName.split(".").pop() || "file"
      : "file";

    const storagePath =
      `telegram/${file.file_unique_id}.${extension}`;

    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(storagePath, buffer, {
        contentType: mimeType,
        upsert: true,
      });

    if (error) {
      console.error("EduDz Storage:", error.message);
      return null;
    }

    const { data } = supabase.storage
      .from(BUCKET)
      .getPublicUrl(storagePath);

    return {
      url: data.publicUrl,
      name: fileName,
      mimeType,
    };
  } catch (error) {
    console.error(
      "EduDz Telegram file:",
      error instanceof Error
        ? error.message
        : "Download failed"
    );

    return null;
  }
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

    if (
      !botToken ||
      !webhookSecret ||
      !supabaseUrl ||
      !serviceKey
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "إعدادات الخدمة غير مكتملة",
        },
        { status: 500 }
      );
    }

    const receivedSecret = request.headers.get(
      "x-telegram-bot-api-secret-token"
    );

    if (receivedSecret !== webhookSecret) {
      return NextResponse.json(
        {
          success: false,
          message: "طلب غير مصرح به",
        },
        { status: 401 }
      );
    }

    const update =
      (await request.json()) as TelegramUpdate;

    const message =
      update.channel_post ||
      update.edited_channel_post ||
      update.message;

    if (!message?.chat) {
      return NextResponse.json({
        success: true,
        ignored: true,
      });
    }

    const rawText =
      message.caption || message.text || "";

    if (
      /^\/[a-z0-9_]+(?:@\w+)?(?:\s|$)/i.test(
        rawText.trim()
      )
    ) {
      return NextResponse.json({
        success: true,
        ignored: true,
        reason: "bot_command",
      });
    }

    const text = cleanText(rawText);
    const attachment = getAttachment(message);
    const submittedUrl = extractUrl(text);

    const sourceUrl =
      submittedUrl || getMessageUrl(message);

    if (!sourceUrl || (!text && !attachment)) {
      return NextResponse.json({
        success: true,
        ignored: true,
        reason: "no_resource_content",
      });
    }

    const publicContent = submittedUrl
      ? await getPublicTelegramContent(submittedUrl)
      : {
          title: null,
          description: null,
        };

    const textWithoutUrls = cleanText(
      text.replace(/https?:\/\/[^\s<>"']+/gi, "")
    );

    const fileName = attachment
      ? getFileName(
          attachment.file,
          attachment.type
        )
      : null;

    const title =
      textWithoutUrls.slice(0, 180) ||
      publicContent.title ||
      fileName ||
      message.chat.title ||
      "منشور Telegram";

    const description = [
      textWithoutUrls,
      publicContent.description,
      submittedUrl
        ? `رابط المنشور: ${submittedUrl}`
        : "",
      message.chat.title
        ? `القناة: ${message.chat.title}`
        : "",
      message.from?.username
        ? `الناشر: @${message.from.username}`
        : "",
    ]
      .filter(Boolean)
      .join(" | ")
      .slice(0, 3000);

    const classification = classify(
      title,
      description
    );

    // إنشاء اتصال Supabase بالطريقة الصحيحة
    const supabase = createClient(
      supabaseUrl,
      serviceKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );

    let storedFile: {
      url: string;
      name: string;
      mimeType: string;
    } | null = null;

    if (attachment) {
      storedFile = await downloadAndStoreFile(
        botToken,
        supabase,
        attachment.file,
        attachment.type
      );
    }

    const resource = {
      title,
      source_url: sourceUrl,
      description,
      file_url: storedFile?.url || null,
      platform: "telegram",
      ...classification,
      published_at: new Date(
        message.date * 1000
      ).toISOString(),
      rights_status: "pending",
      review_status: "pending",
      external_file_id:
        attachment?.file.file_id || null,
      external_file_name:
        storedFile?.name || fileName,
      external_file_type:
        storedFile?.mimeType ||
        attachment?.type ||
        null,
    };

    const { error } = await supabase
      .from("discovered_resources")
      .upsert(resource, {
        onConflict: "source_url",
        ignoreDuplicates: false,
      });

    if (error) {
      console.error(
        "EduDz Telegram:",
        error.message
      );

      return NextResponse.json(
        {
          success: false,
          message: "تعذر حفظ المورد",
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      saved: true,
      file_uploaded: Boolean(storedFile),
      classified: Boolean(
        classification.stage ||
        classification.level ||
        classification.subject ||
        classification.resource_type
      ),
    });
  } catch (error) {
    console.error(
      "EduDz Telegram Webhook:",
      error instanceof Error
        ? error.message
        : "Unknown error"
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
