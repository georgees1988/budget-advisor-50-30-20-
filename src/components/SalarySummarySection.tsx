import { RotateCcw, Sparkles } from 'lucide-react';
import type { BudgetAnalysis, CurrencyCode } from '../types/budget';
import { CURRENCIES, formatMoney, formatSignedMoney } from '../utils/budget';

interface SalarySummarySectionProps {
  salaryInput: string;
  currency: CurrencyCode;
  analysis: BudgetAnalysis;
  onSalaryChange: (value: string) => void;
  onCurrencyChange: (currency: CurrencyCode) => void;
  onLoadSample: () => void;
  onClearAll: () => void;
}

export function SalarySummarySection({
  salaryInput,
  currency,
  analysis,
  onSalaryChange,
  onCurrencyChange,
  onLoadSample,
  onClearAll,
}: SalarySummarySectionProps) {
  const { salary, totalAllocated, unallocated, buckets, healthStatus, healthLabel } = analysis;

  const needsWidth = salary > 0 ? Math.min(100, (buckets.needs.actualAmount / salary) * 100) : 0;
  const wantsWidth =
    salary > 0 ? Math.min(Math.max(0, 100 - needsWidth), (buckets.wants.actualAmount / salary) * 100) : 0;
  const savingsWidth =
    salary > 0
      ? Math.min(Math.max(0, 100 - needsWidth - wantsWidth), (buckets.savings.actualAmount / salary) * 100)
      : 0;

  const healthTextColor =
    healthStatus === 'balanced'
      ? 'text-emerald-700'
      : healthStatus === 'deficit'
        ? 'text-rose-700'
        : healthStatus === 'needs_adjustment'
          ? 'text-amber-700'
          : 'text-slate-600';

  return (
    <section
      id="salary-section"
      aria-labelledby="salary-heading"
      className="rounded-xl border border-slate-200 bg-white p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 id="salary-heading" className="font-display text-2xl font-bold text-slate-900">
            تنظيم الراتب الشهري بقاعدة 50/30/20
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            أدخل صافي راتبك الشهري ووزّع مصاريفك الحالية لنحسب التوزيع الفعلي ونكشف الفجوات فورًا.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onLoadSample}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
            <span>تحميل مثال توضيحي</span>
          </button>
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>تفريغ الحاسبة</span>
          </button>
        </div>
      </div>

      {/* Input row */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-12">
        <div className="sm:col-span-7">
          <label htmlFor="monthly-salary-input" className="block text-sm font-semibold text-slate-800">
            إجمالي الدخل الشهري / صافي الراتب
          </label>
          <div className="mt-1.5 relative">
            <input
              id="monthly-salary-input"
              type="number"
              min="0"
              step="100"
              inputMode="numeric"
              placeholder="مثال: 12000"
              value={salaryInput}
              onChange={(e) => onSalaryChange(e.target.value)}
              className="font-num w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-lg font-semibold text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
            />
          </div>
        </div>

        <div className="sm:col-span-5">
          <label htmlFor="currency-select" className="block text-sm font-semibold text-slate-800">
            العملة المستخدمة
          </label>
          <select
            id="currency-select"
            value={currency}
            onChange={(e) => onCurrencyChange(e.target.value as CurrencyCode)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
          >
            {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => (
              <option key={code} value={code}>
                {CURRENCIES[code].label} ({CURRENCIES[code].symbol})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 4-column summary strip separated by subtle hairline dividers */}
      <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-200 pt-5 lg:grid-cols-4">
        <div>
          <div className="text-xs font-medium text-slate-500">هدف الاحتياجات (50%)</div>
          <div className="tabular-nums mt-1 text-lg font-bold text-slate-900">
            {formatMoney(buckets.needs.targetAmount, currency)}
          </div>
          <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
            الفعلي: {formatMoney(buckets.needs.actualAmount, currency)} ({buckets.needs.actualPercent}%)
          </div>
        </div>

        <div>
          <div className="text-xs font-medium text-slate-500">هدف الرغبات (30%)</div>
          <div className="tabular-nums mt-1 text-lg font-bold text-slate-900">
            {formatMoney(buckets.wants.targetAmount, currency)}
          </div>
          <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
            الفعلي: {formatMoney(buckets.wants.actualAmount, currency)} ({buckets.wants.actualPercent}%)
          </div>
        </div>

        <div>
          <div className="text-xs font-medium text-slate-500">هدف المدخرات (20%)</div>
          <div className="tabular-nums mt-1 text-lg font-bold text-slate-900">
            {formatMoney(buckets.savings.targetAmount, currency)}
          </div>
          <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
            الفعلي: {formatMoney(buckets.savings.actualAmount, currency)} ({buckets.savings.actualPercent}%)
          </div>
        </div>

        <div>
          <div className="text-xs font-medium text-slate-500">حالة الميزانية · الفائض/العجز</div>
          <div className={`mt-1 text-base font-bold ${healthTextColor}`}>{healthLabel}</div>
          <div className="mt-0.5 text-xs text-slate-600 tabular-nums">
            {salary > 0 ? (
              <>
                المتبقي: {formatSignedMoney(unallocated, currency)} من أصل{' '}
                {formatMoney(totalAllocated, currency)} موزع
              </>
            ) : (
              'أدخل راتبك لحساب التوازن'
            )}
          </div>
        </div>
      </div>

      {/* Actual vs Ideal proportional bar */}
      <div className="mt-5 border-t border-slate-100 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <span className="font-semibold text-slate-800">مؤشر التوزيع الفعلي مقارنة بالراتب</span>
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-teal-700" aria-hidden="true" />
              الاحتياجات ({buckets.needs.actualPercent}%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" aria-hidden="true" />
              الرغبات ({buckets.wants.actualPercent}%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" aria-hidden="true" />
              المدخرات ({buckets.savings.actualPercent}%)
            </span>
          </div>
        </div>

        <div
          className="mt-2.5 flex h-3 w-full overflow-hidden rounded-full bg-slate-100"
          role="img"
          aria-label={`التوزيع الفعلي: ${buckets.needs.actualPercent}% احتياجات، ${buckets.wants.actualPercent}% رغبات، ${buckets.savings.actualPercent}% مدخرات`}
        >
          {needsWidth > 0 && (
            <div
              className="h-full bg-teal-700 transition-all duration-200"
              style={{ width: `${needsWidth}%` }}
            />
          )}
          {wantsWidth > 0 && (
            <div
              className="h-full bg-amber-500 transition-all duration-200"
              style={{ width: `${wantsWidth}%` }}
            />
          )}
          {savingsWidth > 0 && (
            <div
              className="h-full bg-emerald-600 transition-all duration-200"
              style={{ width: `${savingsWidth}%` }}
            />
          )}
        </div>
      </div>
    </section>
  );
}
