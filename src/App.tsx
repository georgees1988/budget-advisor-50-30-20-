import { useEffect, useMemo, useState } from 'react';
import type { ChatMessage, CurrencyCode, ExpenseItem } from './types/budget';
import {
  analyzeBudget,
  buildBudgetContextSummary,
  SAMPLE_EXPENSES,
  SAMPLE_SALARY,
} from './utils/budget';
import { TopBar } from './components/TopBar';
import { SalarySummarySection } from './components/SalarySummarySection';
import { ComparisonTable } from './components/ComparisonTable';
import { ExpenseLedger } from './components/ExpenseLedger';
import { RecommendationsPanel } from './components/RecommendationsPanel';
import { AdvisorPanel } from './components/AdvisorPanel';

const STORAGE_KEY = 'salary_advisor_50_30_20_v2';
const LEGACY_STORAGE_KEY = 'salary_advisor_50_30_20_v1';

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome-msg',
  role: 'assistant',
  timestamp: Date.now(),
  content: `مرحبًا بك! أنا مستشارك المالي الشخصي لتنظيم ميزانيتك وفق **قاعدة 50/30/20**:

- **50% للاحتياجات الضرورية:** الإيجار، الفواتير الأساسية، البقالة، المواصلات، والصحة.
- **30% للرغبات ونمط الحياة:** الترفيه، المطاعم، الاشتراكات، والتسوق الشخصي.
- **20% للمدخرات والاستثمار:** صندوق الطوارئ، الاستثمار، وسداد الديون غير الأساسية.

يمكنك إدخال راتبك ومصاريفك في الحاسبة ثم الضغط على **تحليل ميزانيتي الآن**، أو كتابة دخلك ومصاريفك هنا في رسالة واحدة وسأحللها لك فورًا.`,
};

interface StoredState {
  salaryInput: string;
  currency: CurrencyCode;
  items: ExpenseItem[];
}

function loadInitialState(): StoredState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredState>;
      if (
        typeof parsed.salaryInput === 'string' &&
        Array.isArray(parsed.items) &&
        parsed.currency
      ) {
        return {
          salaryInput: parsed.salaryInput,
          currency: parsed.currency,
          items: parsed.items,
        };
      }
    }

    const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw) as Partial<StoredState>;
      if (
        typeof legacy.salaryInput === 'string' &&
        Array.isArray(legacy.items) &&
        legacy.salaryInput !== String(SAMPLE_SALARY)
      ) {
        return {
          salaryInput: legacy.salaryInput,
          currency: legacy.currency || 'EGP',
          items: legacy.items,
        };
      }
    }
  } catch {
    // ignore storage errors
  }

  return {
    salaryInput: String(SAMPLE_SALARY),
    currency: 'EGP',
    items: SAMPLE_EXPENSES,
  };
}

export default function App() {
  const initial = useMemo(() => loadInitialState(), []);
  const [salaryInput, setSalaryInput] = useState<string>(initial.salaryInput);
  const [currency, setCurrency] = useState<CurrencyCode>(initial.currency);
  const [items, setItems] = useState<ExpenseItem[]>(initial.items);

  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [isSending, setIsSending] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ salaryInput, currency, items }),
      );
    } catch {
      // ignore quota errors
    }
  }, [salaryInput, currency, items]);

  const numericSalary = Number(salaryInput) || 0;

  const analysis = useMemo(
    () => analyzeBudget(numericSalary, items, currency),
    [numericSalary, items, currency],
  );

  const handleAddItem = (newItem: Omit<ExpenseItem, 'id'>) => {
    const id = `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setItems((prev) => [{ ...newItem, id }, ...prev]);
  };

  const handleUpdateItem = (
    id: string,
    updates: Partial<Omit<ExpenseItem, 'id'>>,
  ) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item)),
    );
  };

  const handleDeleteItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleLoadSample = () => {
    setSalaryInput(String(SAMPLE_SALARY));
    setCurrency('EGP');
    setItems(SAMPLE_EXPENSES);
  };

  const handleClearAll = () => {
    setSalaryInput('');
    setItems([]);
  };

  const handleApplyExtractedBudget = (extracted: {
    salary?: number;
    currency?: CurrencyCode;
    items: Array<{ name: string; amount: number; bucket: ExpenseItem['bucket'] }>;
  }) => {
    if (extracted.salary && extracted.salary > 0) {
      setSalaryInput(String(extracted.salary));
    }
    if (extracted.currency) {
      setCurrency(extracted.currency);
    }
    if (extracted.items.length > 0) {
      setItems(
        extracted.items.map((item, idx) => ({
          id: `ext-${Date.now()}-${idx}`,
          name: item.name,
          amount: item.amount,
          bucket: item.bucket,
        })),
      );
    }
  };

  const sendMessageToAdvisor = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isSending) return;

    setChatError(null);
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: Date.now(),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setIsSending(true);

    try {
      const budgetSummary = buildBudgetContextSummary(
        numericSalary,
        currency,
        items,
        analysis,
      );

      const response = await fetch('/api/advisor/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          budgetSummary,
          history: nextMessages
            .filter((m) => m.id !== 'welcome-msg')
            .slice(-8)
            .map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const data = (await response.json()) as { reply?: string; error?: string };
      if (!response.ok || !data.reply) {
        throw new Error(data.error || 'تعذر الحصول على رد من المستشار.');
      }

      const assistantMsg: ChatMessage = {
        id: `asst-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setChatError(
        err instanceof Error ? err.message : 'حدث خطأ أثناء الاتصال بالمستشار الذكي.',
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleExtractFromText = async (text: string) => {
    setChatError(null);
    setIsExtracting(true);
    try {
      const response = await fetch('/api/advisor/parse-budget', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });

      const data = (await response.json()) as {
        salary?: number;
        currency?: CurrencyCode;
        items?: Array<{ name: string; amount: number; bucket: ExpenseItem['bucket'] }>;
        error?: string;
      };

      if (!response.ok) {
        throw new Error(data.error || 'تعذر استخراج الأرقام من النص.');
      }

      handleApplyExtractedBudget({
        salary: data.salary,
        currency: data.currency,
        items: data.items ?? [],
      });

      const summaryNote =
        data.items && data.items.length > 0
          ? `تم تحديث الحاسبة تلقائيًا براتب ${data.salary || numericSalary} وعدد ${data.items.length} بنود مصنفة.`
          : 'لم أجد بنود مصاريف واضحة في النص لإضافتها للحاسبة.';

      setMessages((prev) => [
        ...prev,
        {
          id: `ext-msg-${Date.now()}`,
          role: 'assistant',
          content: summaryNote,
          timestamp: Date.now(),
        },
      ]);
    } catch (err) {
      setChatError(
        err instanceof Error ? err.message : 'تعذر تحليل النص إلى بنود مالية.',
      );
    } finally {
      setIsExtracting(false);
    }
  };

  const handleAnalyzeCurrentBudget = () => {
    const prompt =
      numericSalary > 0
        ? `حلل ميزانيتي الحالية المسجلة في الحاسبة وقارنها بقاعدة 50/30/20 في جدول واضح مع أهم التوصيات العملية لسد الفجوات.`
        : `أرغب في تنظيم راتبي وفق قاعدة 50/30/20، ما المعلومات التي تحتاجها مني للبدء؟`;

    const advisorEl = document.getElementById('advisor-section');
    if (advisorEl) {
      advisorEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    void sendMessageToAdvisor(prompt);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <TopBar onAnalyzeNow={handleAnalyzeCurrentBudget} isAnalyzing={isSending} />

      <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          <div className="space-y-6 lg:col-span-7 xl:col-span-7">
            <SalarySummarySection
              salaryInput={salaryInput}
              currency={currency}
              analysis={analysis}
              onSalaryChange={setSalaryInput}
              onCurrencyChange={setCurrency}
              onLoadSample={handleLoadSample}
              onClearAll={handleClearAll}
            />

            <ComparisonTable analysis={analysis} currency={currency} />

            <ExpenseLedger
              items={items}
              currency={currency}
              onAddItem={handleAddItem}
              onUpdateItem={handleUpdateItem}
              onDeleteItem={handleDeleteItem}
              onLoadSample={handleLoadSample}
            />

            <RecommendationsPanel analysis={analysis} currency={currency} />
          </div>

          <div className="lg:col-span-5 xl:col-span-5">
            <AdvisorPanel
              messages={messages}
              isSending={isSending}
              isExtracting={isExtracting}
              error={chatError}
              onSendMessage={sendMessageToAdvisor}
              onExtractFromText={handleExtractFromText}
              onApplyExtractedBudget={handleApplyExtractedBudget}
              onClearChat={() => {
                setMessages([WELCOME_MESSAGE]);
                setChatError(null);
              }}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
