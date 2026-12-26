import { AlertTriangle, CheckCircle2, ShieldCheck, TrendingUp } from 'lucide-react';
import type { BudgetAnalysis, CurrencyCode } from '../types/budget';
import { formatMoney } from '../utils/budget';

interface RecommendationsPanelProps {
  analysis: BudgetAnalysis;
  currency: CurrencyCode;
}

export function RecommendationsPanel({ analysis, currency }: RecommendationsPanelProps) {
  const { recommendations, salary, emergencyFund3Months, emergencyFund6Months } = analysis;

  return (
    <section
      aria-labelledby="recommendations-heading"
      className="rounded-xl border border-slate-200 bg-white p-6"
    >
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <h2 id="recommendations-heading" className="font-display text-lg font-bold text-slate-900">
          الفجوات والتوصيات العملية
        </h2>
        {salary > 0 && (
          <div className="inline-flex items-center gap-1.5 text-xs text-slate-600">
            <ShieldCheck className="h-4 w-4 text-teal-700" aria-hidden="true" />
            <span>
              صندوق الطوارئ المستهدف (3–6 أشهر):{' '}
              <strong className="font-num text-slate-900">
                {formatMoney(emergencyFund3Months, currency)} – {formatMoney(emergencyFund6Months, currency)}
              </strong>
            </span>
          </div>
        )}
      </div>

      <ul className="mt-4 divide-y divide-slate-100 border-t border-slate-100">
        {recommendations.map((rec) => {
          const icon =
            rec.severity === 'positive' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
            ) : rec.severity === 'warning' ? (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" aria-hidden="true" />
            ) : (
              <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
            );

          return (
            <li key={rec.id} className="flex items-start gap-3 py-3.5 first:pt-4 last:pb-0">
              {icon}
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-slate-900">{rec.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{rec.detail}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
