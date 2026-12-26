import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import type { BucketType, BudgetAnalysis, CurrencyCode } from '../types/budget';
import { formatItemCount, formatMoney, formatSignedMoney } from '../utils/budget';

interface ComparisonTableProps {
  analysis: BudgetAnalysis;
  currency: CurrencyCode;
}

const BUCKET_ORDER: BucketType[] = ['needs', 'wants', 'savings'];

export function ComparisonTable({ analysis, currency }: ComparisonTableProps) {
  const { salary, totalAllocated, unallocated, unallocatedPercent, buckets } = analysis;

  return (
    <section
      id="comparison-section"
      aria-labelledby="comparison-heading"
      className="rounded-xl border border-slate-200 bg-white p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 id="comparison-heading" className="font-display text-lg font-bold text-slate-900">
            مقارنة التوزيع الفعلي مع قاعدة 50/30/20
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            القيم الموجبة في عمود الفرق تعني إنفاقًا أو تخصيصًا أعلى من السقف المستهدف، والسالبة تعني أقل من المستهدف.
          </p>
        </div>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[600px] border-collapse text-right text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
              <th scope="col" className="py-2.5 pl-3 font-semibold">
                الفئة
              </th>
              <th scope="col" className="py-2.5 px-3 font-semibold">
                المستهدف (النسبة / المبلغ)
              </th>
              <th scope="col" className="py-2.5 px-3 font-semibold">
                الفعلي (النسبة / المبلغ)
              </th>
              <th scope="col" className="py-2.5 px-3 font-semibold">
                الفرق (الفجوة)
              </th>
              <th scope="col" className="py-2.5 pr-3 font-semibold">
                التقييم
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {BUCKET_ORDER.map((bucketKey) => {
              const row = buckets[bucketKey];
              const isAlert =
                (bucketKey !== 'savings' && row.status === 'over') ||
                (bucketKey === 'savings' && row.status === 'under');

              const statusColorClass =
                row.status === 'balanced'
                  ? 'text-emerald-700'
                  : isAlert
                    ? 'text-rose-700'
                    : 'text-slate-700';

              const diffColorClass =
                isAlert
                  ? 'text-rose-700'
                  : row.status === 'balanced'
                    ? 'text-emerald-700'
                    : 'text-slate-700';

              return (
                <tr key={bucketKey} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 pl-3 align-top">
                    <div className="font-semibold text-slate-900">{row.label}</div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      {formatItemCount(row.itemCount)}
                    </div>
                  </td>
                  <td className="py-3 px-3 tabular-nums text-slate-700 align-top">
                    <span className="font-semibold text-slate-900">
                      {formatMoney(row.targetAmount, currency)}
                    </span>
                    <span className="mr-1.5 text-xs text-slate-500">({row.targetPercent}%)</span>
                  </td>
                  <td className="py-3 px-3 tabular-nums text-slate-900 align-top">
                    <span className="font-semibold">{formatMoney(row.actualAmount, currency)}</span>
                    <span className="mr-1.5 text-xs text-slate-500">({row.actualPercent}%)</span>
                  </td>
                  <td className={`py-3 px-3 tabular-nums font-semibold align-top ${diffColorClass}`}>
                    {salary > 0 ? (
                      <>
                        <span>{formatSignedMoney(row.differenceAmount, currency)}</span>
                        <span className="mr-1.5 text-xs font-normal">
                          ({row.differencePercent > 0 ? '+' : ''}
                          {row.differencePercent}%)
                        </span>
                      </>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="py-3 pr-3 align-top">
                    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${statusColorClass}`}>
                      {row.status === 'balanced' ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      ) : isAlert ? (
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      ) : (
                        <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      )}
                      <span>{row.statusLabel}</span>
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="border-t border-slate-200 bg-slate-50/70 font-semibold text-slate-900">
              <td className="py-3 pl-3">الإجمالي الموزع</td>
              <td className="py-3 px-3 tabular-nums">
                {formatMoney(salary, currency)}{' '}
                <span className="text-xs font-normal text-slate-500">(100%)</span>
              </td>
              <td className="py-3 px-3 tabular-nums">
                {formatMoney(totalAllocated, currency)}{' '}
                <span className="text-xs font-normal text-slate-500">
                  ({salary > 0 ? Math.round((totalAllocated / salary) * 1000) / 10 : 0}%)
                </span>
              </td>
              <td
                className={`py-3 px-3 tabular-nums ${
                  unallocated < 0
                    ? 'text-rose-700'
                    : unallocated > 0
                      ? 'text-amber-700'
                      : 'text-emerald-700'
                }`}
              >
                {salary > 0 ? (
                  <>
                    {formatSignedMoney(unallocated === 0 ? 0 : -unallocated, currency)}{' '}
                    <span className="text-xs font-normal">
                      ({unallocated < 0 ? 'عجز ' : 'متبقي '}
                      {Math.abs(unallocatedPercent)}%)
                    </span>
                  </>
                ) : (
                  '—'
                )}
              </td>
              <td className="py-3 pr-3 text-xs">
                {salary <= 0
                  ? '—'
                  : unallocated < 0
                    ? 'تجاوز للراتب'
                    : unallocated > 0
                      ? 'فائض قابل للادخار'
                      : 'موزع بالكامل'}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
