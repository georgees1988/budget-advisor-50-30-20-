interface TopBarProps {
  onAnalyzeNow: () => void;
  isAnalyzing: boolean;
}

export function TopBar({ onAnalyzeNow, isAnalyzing }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
        <a
          href="#salary-section"
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          مستشار الميزانية
        </a>

        <nav
          aria-label="التنقل الرئيسي"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          <a
            href="#salary-section"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            الدخل والتوزيع
          </a>
          <a
            href="#comparison-section"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            مقارنة 50/30/20
          </a>
          <a
            href="#ledger-section"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            سجل المصاريف
          </a>
          <a
            href="#advisor-section"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            المستشار الذكي
          </a>
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={onAnalyzeNow}
            disabled={isAnalyzing}
            className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-teal-800 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isAnalyzing ? 'جارٍ التحليل...' : 'تحليل ميزانيتي الآن'}
          </button>
        </div>
      </div>
    </header>
  );
}
