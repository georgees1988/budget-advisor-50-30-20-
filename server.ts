import express from 'express';
import dotenv from 'dotenv';
import dns from 'node:dns';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();
dns.setDefaultResultOrder('ipv4first');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SYSTEM_INSTRUCTION = `أنت مستشار مالي ذكي وخبير في التخطيط المالي الشخصي. مهمتك مساعدة المستخدمين على تنظيم رواتبهم وميزانيتهم بناءً على قاعدة 50/30/20 الشهيرة:
- 50% الاحتياجات الضرورية (Needs): الإيجار، الفواتير الأساسية، البقالة، المواصلات، الرعاية الصحية، والديون الأساسية.
- 30% الرغبات ونمط الحياة (Wants): الترفيه، الخروج مع الأصدقاء، الاشتراكات (مثل Netflix وSpotify)، التسوق الشخصي، والوجبات الجاهزة.
- 20% المدخرات والاستثمار (Savings & Investments): الطوارئ، الاستثمار، سداد الديون غير الأساسية، والتقاعد.

أسلوب التعامل:
- احترافي، ودود، ومشجع.
- قدّم نصائح عملية ومحددة بناءً على أرقام واقعية يطرحها المستخدم.
- استخدم الجداول والنقاط المنظمة (Markdown tables & bullet points) لتسهيل قراءة التحليل المالي.

آلية العمل مع المستخدم:
1. إذا لم يذكر المستخدم إجمالي دخله الشهري أو صافي الراتب بعد، اطلب منه إدخاله بلطف.
2. اطلب منه توزيع مصاريفه الحالية أو استقبلها منه في رسالة واحدة.
3. احسب التوزيع الفعلي وقارنه بقاعدة 50/30/20 في جدول واضح (الفئة، المستهدف % والمبلغ، الفعلي % والمبلغ، الفرق/الفجوة).
4. حدد الفجوات أو مجالات الإنفاق الزائد وقدّم 3 إلى 5 توصيات قابلة للتنفيذ لتقليل المصاريف أو زيادة المدخرات بأرقام محددة.`;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error('MISSING_API_KEY');
    (err as Error & { status?: number }).status = 500;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: 15000,
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
}

function mapGeminiError(error: unknown): { status: number; message: string } {
  const rawMessage = error instanceof Error ? error.message : String(error);

  if (rawMessage === 'MISSING_API_KEY') {
    return {
      status: 503,
      message:
        'مفتاح Gemini API غير مضبوط بعد. يرجى التحقق من إعداد المفتاح في لوحة Settings > Secrets.',
    };
  }
  if (
    rawMessage.includes('PERMISSION_DENIED') ||
    rawMessage.includes('API_KEY_INVALID') ||
    rawMessage.includes('403')
  ) {
    return {
      status: 403,
      message:
        'تعذر التحقق من صلاحية مفتاح Gemini API. يرجى مراجعة المفتاح في لوحة Settings > Secrets.',
    };
  }
  if (rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')) {
    return {
      status: 429,
      message:
        'تم بلوغ الحد اليومي المؤقت لطلبات المستشار الذكي على الباقة المجانية. يمكنك اختيار مفتاح مدفوع لزيادة الحصة عبر Settings > Secrets، كما يمكنك الاستمرار في استخدام الحاسبة وجدول 50/30/20 والتوصيات التلقائية بشكل كامل.',
    };
  }
  return {
    status: 500,
    message: 'حدث خطأ أثناء الاتصال بالمستشار الذكي. يرجى المحاولة مرة أخرى.',
  };
}

async function runInteractionWithFallback(
  ai: GoogleGenAI,
  params: {
    system_instruction: string;
    input: string;
    response_format?: {
      type: 'text';
      mime_type: 'application/json';
      schema: Record<string, unknown>;
    };
  },
) {
  try {
    return await ai.interactions.create(
      {
        model: 'gemini-4-hydrogen',
        system_instruction: params.system_instruction,
        input: params.input,
        generation_config: { thinking_level: 'low' },
        store: false,
        ...(params.response_format ? { response_format: params.response_format } : {}),
      },
      { maxRetries: 0, timeout: 15000 },
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
      return await ai.interactions.create(
        {
          model: 'gemini-3.5-flash-lite',
          system_instruction: params.system_instruction,
          input: params.input,
          store: false,
          ...(params.response_format ? { response_format: params.response_format } : {}),
        },
        { maxRetries: 0, timeout: 15000 },
      );
    }
    throw err;
  }
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/advisor/chat', async (req, res) => {
    try {
      const { message, history, budgetSummary } = req.body as {
        message?: string;
        history?: Array<{ role: 'user' | 'assistant'; content: string }>;
        budgetSummary?: string;
      };

      if (!message || typeof message !== 'string' || !message.trim()) {
        res.status(400).json({ error: 'يرجى كتابة رسالة أو سؤال للمستشار.' });
        return;
      }

      const ai = getAiClient();

      const recentHistory = Array.isArray(history)
        ? history
            .slice(-8)
            .map((h) => `${h.role === 'user' ? 'المستخدم' : 'المستشار'}: ${h.content}`)
            .join('\n\n')
        : '';

      const promptParts: string[] = [];
      if (budgetSummary && typeof budgetSummary === 'string' && budgetSummary.trim()) {
        promptParts.push(`بيانات ميزانية المستخدم الحالية في الحاسبة:\n${budgetSummary.trim()}`);
      }
      if (recentHistory) {
        promptParts.push(`سياق المحادثة السابقة:\n${recentHistory}`);
      }
      promptParts.push(`رسالة المستخدم الحالية:\n${message.trim()}`);

      const interaction = await runInteractionWithFallback(ai, {
        system_instruction: SYSTEM_INSTRUCTION,
        input: promptParts.join('\n\n---\n\n'),
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'لم يصل رد نصي من المستشار الذكي. حاول إعادة صياغة الطلب.' });
        return;
      }

      res.json({ reply });
    } catch (error) {
      console.error('Error in /api/advisor/chat:', error);
      const mapped = mapGeminiError(error);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/advisor/parse-budget', async (req, res) => {
    try {
      const { text } = req.body as { text?: string };
      if (!text || typeof text !== 'string' || !text.trim()) {
        res.status(400).json({ error: 'يرجى إدخال نص يحتوي على الراتب والمصاريف.' });
        return;
      }

      const ai = getAiClient();

      const interaction = await runInteractionWithFallback(ai, {
        system_instruction:
          'أنت محلل بيانات مالية. استخرج صافي الراتب الشهري والعملة وقائمة البنود المصنفة حسب قاعدة 50/30/20 بدقة من نص المستخدم باللغة العربية أو الإنجليزية. صنّف كل بند إلى needs (الاحتياجات الضرورية مثل الإيجار والفواتير والبقالة والمواصلات والصحة والديون الأساسية) أو wants (الرغبات مثل المطاعم والاشتراكات والترفيه والتسوق) أو savings (المدخرات والاستثمار والطوارئ).',
        input: `استخرج الراتب وبنود الميزانية من النص التالي:\n${text.trim()}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              salary: {
                type: 'number',
                description: 'صافي الراتب الشهري إذا ذُكر، أو 0 إذا لم يُذكر.',
              },
              currency: {
                type: 'string',
                description: 'رمز العملة من بين EGP, SAR, AED, KWD, USD أو EGP افتراضيًا.',
              },
              items: {
                type: 'array',
                description: 'قائمة المصاريف والمدخرات المستخرجة.',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string', description: 'اسم البند' },
                    amount: { type: 'number', description: 'المبلغ الشهري' },
                    bucket: {
                      type: 'string',
                      description: 'أحد القيم: needs أو wants أو savings',
                    },
                  },
                  required: ['name', 'amount', 'bucket'],
                },
              },
            },
            required: ['salary', 'currency', 'items'],
          },
        },
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'تعذر استخراج بيانات الميزانية من النص.' });
        return;
      }

      const parsed = JSON.parse(rawJson) as {
        salary?: number;
        currency?: string;
        items?: Array<{ name?: string; amount?: number; bucket?: string }>;
      };

      const validCurrencies = new Set(['SAR', 'EGP', 'AED', 'KWD', 'USD']);
      const validBuckets = new Set(['needs', 'wants', 'savings']);

      const cleanCurrency =
        parsed.currency && validCurrencies.has(parsed.currency) ? parsed.currency : 'SAR';
      const cleanSalary =
        typeof parsed.salary === 'number' && Number.isFinite(parsed.salary) && parsed.salary > 0
          ? Math.round(parsed.salary)
          : 0;
      const cleanItems = Array.isArray(parsed.items)
        ? parsed.items
            .filter(
              (item) =>
                item &&
                typeof item.name === 'string' &&
                item.name.trim() &&
                typeof item.amount === 'number' &&
                Number.isFinite(item.amount) &&
                item.amount > 0 &&
                typeof item.bucket === 'string' &&
                validBuckets.has(item.bucket),
            )
            .map((item) => ({
              name: item.name!.trim(),
              amount: Math.round(item.amount!),
              bucket: item.bucket as 'needs' | 'wants' | 'savings',
            }))
        : [];

      res.json({
        salary: cleanSalary,
        currency: cleanCurrency,
        items: cleanItems,
      });
    } catch (error) {
      console.error('Error in /api/advisor/parse-budget:', error);
      const mapped = mapGeminiError(error);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Salary Advisor server listening on http://localhost:${port}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
