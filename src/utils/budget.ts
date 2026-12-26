import type {
  BucketAnalysis,
  BucketStatus,
  BucketType,
  BudgetAnalysis,
  CurrencyCode,
  CurrencyConfig,
  ExpenseItem,
  Recommendation,
} from '../types/budget';

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  EGP: { code: 'EGP', label: 'جنيه مصري', symbol: 'ج.م' },
  SAR: { code: 'SAR', label: 'ريال سعودي', symbol: 'ر.س' },
  AED: { code: 'AED', label: 'درهم إماراتي', symbol: 'د.إ' },
  KWD: { code: 'KWD', label: 'دينار كويتي', symbol: 'د.ك' },
  USD: { code: 'USD', label: 'دولار أمريكي', symbol: '$' },
};

export const BUCKET_META: Record<
  BucketType,
  {
    label: string;
    shortLabel: string;
    targetPercent: number;
    description: string;
    examples: string;
  }
> = {
  needs: {
    label: 'الاحتياجات الضرورية',
    shortLabel: 'الاحتياجات',
    targetPercent: 50,
    description: 'الإيجار، الفواتير الأساسية، البقالة، المواصلات، الرعاية الصحية، والديون الأساسية.',
    examples: 'الإيجار، فواتير الكهرباء والماء، المقاضي الأساسية، المواصلات',
  },
  wants: {
    label: 'الرغبات ونمط الحياة',
    shortLabel: 'الرغبات',
    targetPercent: 30,
    description: 'الترفيه، الخروج مع الأصدقاء، الاشتراكات (Netflix وSpotify)، التسوق الشخصي، والوجبات الجاهزة.',
    examples: 'المطاعم والقهوة، الاشتراكات الترفيهية، التسوق، السفر',
  },
  savings: {
    label: 'المدخرات والاستثمار',
    shortLabel: 'المدخرات',
    targetPercent: 20,
    description: 'صندوق الطوارئ، الاستثمار، سداد الديون غير الأساسية، والتقاعد.',
    examples: 'صندوق الطوارئ، الأسهم والصناديق، سداد مبكر للديون، التقاعد',
  },
};

export const SAMPLE_SALARY = 12000;

export const SAMPLE_EXPENSES: ExpenseItem[] = [
  { id: 'sample-1', name: 'إيجار السكن', amount: 3600, bucket: 'needs' },
  { id: 'sample-2', name: 'البقالة والمقاضي الأساسية', amount: 1700, bucket: 'needs' },
  { id: 'sample-3', name: 'فواتير الكهرباء والإنترنت والجوال', amount: 650, bucket: 'needs' },
  { id: 'sample-4', name: 'المواصلات والوقود', amount: 800, bucket: 'needs' },
  { id: 'sample-5', name: 'المطاعم والوجبات الجاهزة والقهوة', amount: 2100, bucket: 'wants' },
  { id: 'sample-6', name: 'التسوق الشخصي والترفيه', amount: 1500, bucket: 'wants' },
  { id: 'sample-7', name: 'اشتراكات رقمية (Netflix / Spotify)', amount: 350, bucket: 'wants' },
  { id: 'sample-8', name: 'تحويل شهري لصندوق الطوارئ والاستثمار', amount: 1300, bucket: 'savings' },
];

export function sanitizeAmount(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.round(value * 100) / 100;
}

export function roundOneDecimal(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 10) / 10;
}

export function formatMoney(amount: number, currency: CurrencyCode = 'EGP'): string {
  const rounded = Number.isFinite(amount) ? Math.round(amount) : 0;
  const safe = rounded === 0 ? 0 : rounded;
  const formatted = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(safe);
  return `${formatted} ${CURRENCIES[currency].symbol}`;
}

export function formatSignedMoney(amount: number, currency: CurrencyCode = 'EGP'): string {
  const rounded = Number.isFinite(amount) ? Math.round(amount) : 0;
  const safe = rounded === 0 ? 0 : rounded;
  const prefix = safe > 0 ? '+' : '';
  const formatted = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(safe);
  return `${prefix}${formatted} ${CURRENCIES[currency].symbol}`;
}

export function formatItemCount(count: number): string {
  if (count === 0) return 'لا توجد بنود';
  if (count === 1) return 'بند واحد مسجل';
  if (count === 2) return 'بندان مسجلان';
  if (count <= 10) return `${count} بنود مسجلة`;
  return `${count} بندًا مسجلًا`;
}

function resolveBucketStatus(
  bucket: BucketType,
  actualPercent: number,
  targetPercent: number,
  salary: number,
): { status: BucketStatus; statusLabel: string } {
  if (salary <= 0) {
    return { status: 'under', statusLabel: 'بانتظار الدخل' };
  }
  const diff = actualPercent - targetPercent;
  const tolerance = 2; // +/- 2 percentage points counts as balanced

  if (bucket === 'savings') {
    if (diff >= -tolerance) {
      return diff > tolerance
        ? { status: 'balanced', statusLabel: 'فوق المستهدف (ممتاز)' }
        : { status: 'balanced', statusLabel: 'متوازن' };
    }
    return { status: 'under', statusLabel: 'أقل من المستهدف' };
  }

  // For Needs and Wants, exceeding target is over-spending
  if (diff > tolerance) {
    return { status: 'over', statusLabel: 'إنفاق زائد' };
  }
  if (diff < -tolerance) {
    return { status: 'under', statusLabel: 'أقل من الحد' };
  }
  return { status: 'balanced', statusLabel: 'متوازن' };
}

export function analyzeBudget(
  rawSalary: number,
  items: ExpenseItem[],
  currency: CurrencyCode = 'EGP',
): BudgetAnalysis {
  const salary = sanitizeAmount(rawSalary);

  const totals: Record<BucketType, number> = {
    needs: 0,
    wants: 0,
    savings: 0,
  };
  const counts: Record<BucketType, number> = {
    needs: 0,
    wants: 0,
    savings: 0,
  };

  for (const item of items) {
    const amount = sanitizeAmount(item.amount);
    totals[item.bucket] += amount;
    counts[item.bucket] += 1;
  }

  const totalAllocated = sanitizeAmount(totals.needs + totals.wants + totals.savings);
  const unallocated = Math.round((salary - totalAllocated) * 100) / 100;
  const unallocatedPercent =
    salary > 0 ? roundOneDecimal((unallocated / salary) * 100) : 0;

  const bucketOrder: BucketType[] = ['needs', 'wants', 'savings'];
  const buckets = {} as Record<BucketType, BucketAnalysis>;

  for (const bucket of bucketOrder) {
    const meta = BUCKET_META[bucket];
    const targetAmount = Math.round((salary * meta.targetPercent) / 100);
    const actualAmount = sanitizeAmount(totals[bucket]);
    const actualPercent =
      salary > 0 ? roundOneDecimal((actualAmount / salary) * 100) : 0;
    const differenceAmount = Math.round(actualAmount - targetAmount);
    const differencePercent = roundOneDecimal(actualPercent - meta.targetPercent);
    const { status, statusLabel } = resolveBucketStatus(
      bucket,
      actualPercent,
      meta.targetPercent,
      salary,
    );

    buckets[bucket] = {
      bucket,
      label: meta.label,
      description: meta.description,
      targetPercent: meta.targetPercent,
      targetAmount,
      actualAmount,
      actualPercent,
      differenceAmount,
      differencePercent,
      status,
      statusLabel,
      itemCount: counts[bucket],
    };
  }

  const recommendations = generateRecommendations(
    salary,
    totalAllocated,
    unallocated,
    buckets,
    currency,
  );

  let healthStatus: BudgetAnalysis['healthStatus'] = 'balanced';
  let healthLabel = 'ميزانية متوازنة';

  if (salary <= 0) {
    healthStatus = 'incomplete';
    healthLabel = 'أدخل الراتب الشهري';
  } else if (unallocated < -1) {
    healthStatus = 'deficit';
    healthLabel = 'عجز في الميزانية';
  } else if (
    buckets.needs.status === 'over' ||
    buckets.wants.status === 'over' ||
    buckets.savings.status === 'under'
  ) {
    healthStatus = 'needs_adjustment';
    healthLabel = 'تحتاج إعادة توزيع';
  }

  const needsBase = buckets.needs.actualAmount > 0 ? buckets.needs.actualAmount : buckets.needs.targetAmount;

  return {
    salary,
    totalAllocated,
    unallocated,
    unallocatedPercent,
    buckets,
    recommendations,
    healthStatus,
    healthLabel,
    emergencyFund3Months: Math.round(needsBase * 3),
    emergencyFund6Months: Math.round(needsBase * 6),
  };
}

function generateRecommendations(
  salary: number,
  totalAllocated: number,
  unallocated: number,
  buckets: Record<BucketType, BucketAnalysis>,
  currency: CurrencyCode,
): Recommendation[] {
  const recs: Recommendation[] = [];

  if (salary <= 0) {
    return [
      {
        id: 'rec-start',
        bucket: 'general',
        severity: 'action',
        title: 'ابدأ بإدخال صافي الراتب الشهري',
        detail: 'أدخل دخلك الشهري الصافي لنحسب لك تلقائيًا سقف 50% للاحتياجات و30% للرغبات و20% للمدخرات.',
      },
    ];
  }

  if (unallocated < 0) {
    const deficit = Math.abs(Math.round(unallocated));
    recs.push({
      id: 'rec-deficit',
      bucket: 'general',
      severity: 'warning',
      title: `تجاوزت دخلك الشهري بمقدار ${formatMoney(deficit, currency)}`,
      detail: `إجمالي المصاريف والالتزامات المسجلة (${formatMoney(totalAllocated, currency)}) أعلى من راتبك. ابدأ بتقليص بند الرغبات أولًا لتغطية هذا العجز قبل التفكير في التزامات جديدة.`,
      impactAmount: deficit,
    });
  }

  if (buckets.wants.status === 'over') {
    const excess = Math.abs(buckets.wants.differenceAmount);
    recs.push({
      id: 'rec-wants-over',
      bucket: 'wants',
      severity: 'warning',
      title: `إنفاق زائد في الرغبات بمقدار ${formatMoney(excess, currency)}`,
      detail: `تستهلك الرغبات حاليًا ${buckets.wants.actualPercent}% من راتبك مقارنة بالحد المستهدف 30%. مراجعة الاشتراكات غير المستخدمة وتحديد ميزانية أسبوعية للوجبات الجاهزة سيوفر ${formatMoney(excess * 12, currency)} سنويًا.`,
      impactAmount: excess,
    });
  }

  if (buckets.needs.status === 'over') {
    const excess = Math.abs(buckets.needs.differenceAmount);
    recs.push({
      id: 'rec-needs-over',
      bucket: 'needs',
      severity: 'warning',
      title: `ضغط في الاحتياجات الضرورية بمقدار ${formatMoney(excess, currency)}`,
      detail: `وصلت الاحتياجات الضرورية إلى ${buckets.needs.actualPercent}% بدلًا من 50%. راجع الفواتير الثابتة أو بدائل التسوق الشهري لتخفيف الضغط على التدفق النقدي.`,
      impactAmount: excess,
    });
  }

  if (buckets.savings.status === 'under') {
    const gap = Math.abs(buckets.savings.differenceAmount);
    recs.push({
      id: 'rec-savings-gap',
      bucket: 'savings',
      severity: 'action',
      title: `فجوة في الادخار والاستثمار قدرها ${formatMoney(gap, currency)} شهريًا`,
      detail: `نسبة ادخارك الحالية ${buckets.savings.actualPercent}% من الراتب (المستهدف 20% = ${formatMoney(buckets.savings.targetAmount, currency)}). تفعيل استقطاع تلقائي يوم نزول الراتب يغلق هذه الفجوة ويضيف ${formatMoney(gap * 12, currency)} خلال سنة.`,
      impactAmount: gap,
    });
  } else {
    recs.push({
      id: 'rec-savings-good',
      bucket: 'savings',
      severity: 'positive',
      title: 'معدل ادخار ممتاز يحقق هدف قاعدة 20%',
      detail: `تدخر حاليًا ${formatMoney(buckets.savings.actualAmount, currency)} (${buckets.savings.actualPercent}%). استمر بتوجيه الفائض إلى صندوق الطوارئ حتى يغطي 3 إلى 6 أشهر من احتياجاتك، ثم انتقل للاستثمار طويل الأجل.`,
    });
  }

  if (unallocated > 0) {
    recs.push({
      id: 'rec-unallocated',
      bucket: 'general',
      severity: 'action',
      title: `لديك فائض غير مخصص قدره ${formatMoney(unallocated, currency)}`,
      detail:
        buckets.savings.status === 'under'
          ? `وجّه هذا الفائض فورًا لسد فجوة المدخرات والاستثمار بدل تركه عرضة للإنفاق العشوائي.`
          : `هذا الفائض يمثل فرصة لتسريع بناء صندوق الطوارئ أو سداد أي ديون قائمة مبكرًا.`,
      impactAmount: Math.round(unallocated),
    });
  }

  return recs;
}

export function buildBudgetContextSummary(
  salary: number,
  currency: CurrencyCode,
  items: ExpenseItem[],
  analysis: BudgetAnalysis,
): string {
  const curr = CURRENCIES[currency];
  const lines = [
    `الراتب الشهري الصافي: ${salary} ${curr.label} (${curr.symbol})`,
    `إجمالي الموزع: ${analysis.totalAllocated} ${curr.symbol} | غير المخصص/المتبقي: ${analysis.unallocated} ${curr.symbol}`,
    `1) الاحتياجات الضرورية (المستهدف 50% = ${analysis.buckets.needs.targetAmount}): الفعلي ${analysis.buckets.needs.actualAmount} (${analysis.buckets.needs.actualPercent}%) — الحالة: ${analysis.buckets.needs.statusLabel}`,
    `2) الرغبات ونمط الحياة (المستهدف 30% = ${analysis.buckets.wants.targetAmount}): الفعلي ${analysis.buckets.wants.actualAmount} (${analysis.buckets.wants.actualPercent}%) — الحالة: ${analysis.buckets.wants.statusLabel}`,
    `3) المدخرات والاستثمار (المستهدف 20% = ${analysis.buckets.savings.targetAmount}): الفعلي ${analysis.buckets.savings.actualAmount} (${analysis.buckets.savings.actualPercent}%) — الحالة: ${analysis.buckets.savings.statusLabel}`,
  ];

  if (items.length > 0) {
    lines.push('تفاصيل البنود المسجلة:');
    for (const item of items) {
      lines.push(`- ${item.name} (${BUCKET_META[item.bucket].shortLabel}): ${item.amount} ${curr.symbol}`);
    }
  } else {
    lines.push('لا توجد بنود مصاريف مسجلة في الحاسبة بعد.');
  }

  return lines.join('\n');
}
