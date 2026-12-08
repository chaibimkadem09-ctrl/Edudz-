import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import mammoth from 'mammoth';
import pdf from 'pdf-parse';
import { createServerSupabase } from '@/lib/supabase-server';

export const runtime = 'nodejs';
const MAX_BYTES = 12 * 1024 * 1024;

export async function POST(req: NextRequest) {
  try {
    const authorization = req.headers.get('authorization') || '';
    const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
    if (!token) return NextResponse.json({error:'يجب تسجيل الدخول أولاً.'},{status:401});
    const supabase = createServerSupabase();
    const { data: authData, error: authError } = await supabase.auth.getUser(token);
    if (authError || !authData.user) return NextResponse.json({error:'جلسة الدخول غير صالحة. أعد تسجيل الدخول.'},{status:401});
    if (!process.env.OPENAI_API_KEY) return NextResponse.json({error:'مفتاح الذكاء الاصطناعي غير مضبوط على الخادم.'},{status:503});
    const form = await req.formData();
    const file = form.get('file');
    const instruction = String(form.get('instruction') || '').trim();
    const level = String(form.get('level') || 'غير محدد');
    const subject = String(form.get('subject') || 'غير محددة');
    if (!(file instanceof File)) return NextResponse.json({error:'لم يتم استلام الملف.'},{status:400});
    if (file.size > MAX_BYTES) return NextResponse.json({error:'حجم الملف يتجاوز 12 ميغابايت.'},{status:413});
    const name = file.name.toLowerCase();
    const bytes = Buffer.from(await file.arrayBuffer());
    let extracted = '';
    if (name.endsWith('.pdf')) {
      const parsed = await pdf(bytes); extracted = parsed.text;
    } else if (name.endsWith('.docx')) {
      const parsed = await mammoth.extractRawText({buffer:bytes}); extracted = parsed.value;
    } else return NextResponse.json({error:'الصيغ المدعومة حالياً: PDF وDOCX.'},{status:415});
    if (!extracted.trim()) return NextResponse.json({error:'لم أتمكن من استخراج نص من الملف. قد يكون PDF ممسوحاً ضوئياً؛ نضيف OCR في مرحلة لاحقة.'},{status:422});
    if (extracted.length > 60000) extracted = extracted.slice(0,60000);
    const client = new OpenAI({apiKey:process.env.OPENAI_API_KEY});
    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || 'gpt-6.2-astra',
      instructions: `أنت مساعد تربوي متخصص في المناهج الجزائرية. تعامل مع الملف بوصفه مادة مصدرية: لا تخترع أهدافاً أو كفاءات أو معلومات منهجية غير موجودة. نفذ طلب المستخدم مع المحافظة على المعنى العلمي والدقة الرياضية. إذا وجدت معلومة ناقصة أو غير مؤكدة فضع تنبيهاً واضحاً بدلاً من اختلاقها. أخرج نصاً منظماً بالعربية، وحافظ على الرموز والعلاقات الرياضية قدر الإمكان. اذكر في النهاية النقاط التي تحتاج مراجعة الأستاذ.`,
      input: `المستوى: ${level}\nالمادة: ${subject}\nالمطلوب: ${instruction || 'حسّن تنظيم هذا الملف ووضوحه دون تغيير مضمونه.'}\n\nالنص المستخرج من الملف:\n${extracted}`
    });
    return NextResponse.json({output:response.output_text, sourceFile:file.name, note:'النتيجة مسودة مولدة آلياً وتحتاج مراجعة الأستاذ ومطابقتها مع الوثائق الرسمية.'});
  } catch (err) {
    console.error('AI edit error',err);
    return NextResponse.json({error:'حدث خطأ أثناء معالجة الملف. تحقق من إعدادات الخادم ثم أعد المحاولة.'},{status:500});
  }
}
