import { useEffect, useRef, useState } from 'react';
import { ArrowDownToLine, Send, Trash2 } from 'lucide-react';
import type { ChatMessage, CurrencyCode, ExpenseItem } from '../types/budget';
import { MarkdownContent } from './MarkdownContent';

interface AdvisorPanelProps {
  messages: ChatMessage[];
  isSending: boolean;
  isExtracting: boolean;
  error: string | null;
  onSendMessage: (text: string) => void;
  onExtractFromText: (text: string) => Promise<void>;
  onApplyExtractedBudget: (extracted: {
    salary?: number;
    currency?: CurrencyCode;
    items: Array<{ name: string; amount: number; bucket: ExpenseItem['bucket'] }>;
  }) => void;
  onClearChat: () => void;
}

const QUICK_PROMPTS = [
  {
    label: 'تحليل ميزانيتي الحالية',
    prompt: 'حلل ميزانيتي الحالية وفق قاعدة 50/30/20 وقدّم لي خطة تحسين في جدول واضح',
  },
  {
    label: 'كيف أصل لـ 20% ادخار؟',
    prompt: 'كيف أقلل بند الرغبات وأزيد مدخراتي إلى 20% شهريًا بخطوات عملية؟',
  },
  {
    label: 'تجربة إدخال مصاريف برسالة',
    prompt:
      'راتبي 10000 جنيه، الإيجار 3500، البقالة 1600، المواصلات 700، المطاعم والاشتراكات 2600، والادخار 600',
  },
];

export function AdvisorPanel({
  messages,
  isSending,
  isExtracting,
  error,
  onSendMessage,
  onExtractFromText,
  onApplyExtractedBudget,
  onClearChat,
}: AdvisorPanelProps) {
  const [draft, setDraft] = useState('');
  const messagesContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = messagesContainerRef.current;
    if (container && (messages.length > 1 || isSending || error)) {
      container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
    }
  }, [messages.length, isSending, error]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || isSending) return;
    onSendMessage(trimmed);
    setDraft('');
  };

  const handleExtractClick = async () => {
    const trimmed = draft.trim();
    if (!trimmed || isExtracting) return;
    await onExtractFromText(trimmed);
  };

  return (
    <aside
      id="advisor-section"
      aria-labelledby="advisor-heading"
      className="flex flex-col rounded-xl border border-slate-200 bg-white lg:sticky lg:top-20 lg:max-h-[calc(100vh-6.5rem)]"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
        <div>
          <h2 id="advisor-heading" className="font-display text-base font-bold text-slate-900">
            المستشار المالي الذكي
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            تحليل عملي بأرقامك مع جداول ونصائح مخصصة لقاعدة 50/30/20
          </p>
        </div>

        {messages.length > 1 && (
          <button
            type="button"
            onClick={onClearChat}
            aria-label="بدء محادثة جديدة مع المستشار"
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>محادثة جديدة</span>
          </button>
        )}
      </div>

      {/* Messages area */}
      <div
        ref={messagesContainerRef}
        className="flex-1 space-y-4 overflow-y-auto px-5 py-4"
        aria-live="polite"
      >
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-start' : 'items-stretch'}`}
            >
              <div className="mb-1 text-xs font-semibold text-slate-500">
                {isUser ? 'أنت' : 'المستشار المالي'}
              </div>
              <div
                className={
                  isUser
                    ? 'max-w-[92%] rounded-xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-sm leading-relaxed text-slate-900'
                    : 'border-b border-slate-100 pb-4 text-sm text-slate-800'
                }
              >
                {isUser ? (
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                ) : (
                  <MarkdownContent content={msg.content} />
                )}

                {msg.extractedBudget && msg.extractedBudget.items.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-2.5">
                    <span className="text-xs text-slate-600">
                      تم رصد {msg.extractedBudget.items.length} بنود مالية في رسالتك.
                    </span>
                    <button
                      type="button"
                      onClick={() => onApplyExtractedBudget(msg.extractedBudget!)}
                      className="inline-flex items-center gap-1.5 rounded-md bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer"
                    >
                      <ArrowDownToLine className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>تطبيق الأرقام على الحاسبة</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {isSending && (
          <div className="py-2 text-xs font-medium text-slate-500">
            جارٍ إعداد التحليل المالي وجدول المقارنة...
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
          >
            {error}
          </div>
        )}

      </div>

      {/* Quick prompts */}
      <div className="border-t border-slate-100 bg-slate-50/60 px-4 py-2.5">
        <div className="mb-2 text-xs font-medium text-slate-500">اقتراحات سريعة:</div>
        <div className="flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((item, index) => (
            <button
              key={index}
              type="button"
              disabled={isSending}
              onClick={() => onSendMessage(item.prompt)}
              className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-teal-600 hover:text-teal-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Composer */}
      <form onSubmit={handleSubmit} className="border-t border-slate-200 p-4">
        <label htmlFor="advisor-input" className="sr-only">
          اكتب راتبك ومصاريفك أو سؤالك للمستشار المالي
        </label>
        <textarea
          id="advisor-input"
          rows={3}
          placeholder="اكتب راتبك ومصاريفك في رسالة واحدة أو اسأل المستشار عن خطتك..."
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSubmit(e);
            }
          }}
          className="w-full resize-none rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
        />

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={!draft.trim() || isExtracting || isSending}
            onClick={handleExtractClick}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowDownToLine className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
            <span>{isExtracting ? 'جارٍ الاستخراج...' : 'استخراج الأرقام للحاسبة'}</span>
          </button>

          <button
            type="submit"
            disabled={!draft.trim() || isSending}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isSending ? 'جارٍ الإرسال...' : 'إرسال للمستشار'}</span>
          </button>
        </div>
      </form>
    </aside>
  );
}
