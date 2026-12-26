export type BucketType = 'needs' | 'wants' | 'savings';

export type CurrencyCode = 'SAR' | 'EGP' | 'AED' | 'KWD' | 'USD';

export interface CurrencyConfig {
  code: CurrencyCode;
  label: string;
  symbol: string;
}

export interface ExpenseItem {
  id: string;
  name: string;
  amount: number;
  bucket: BucketType;
}

export type BucketStatus = 'balanced' | 'over' | 'under';

export interface BucketAnalysis {
  bucket: BucketType;
  label: string;
  description: string;
  targetPercent: number;
  targetAmount: number;
  actualAmount: number;
  actualPercent: number;
  differenceAmount: number; // actualAmount - targetAmount
  differencePercent: number; // actualPercent - targetPercent
  status: BucketStatus;
  statusLabel: string;
  itemCount: number;
}

export interface Recommendation {
  id: string;
  bucket: BucketType | 'general';
  severity: 'action' | 'warning' | 'positive';
  title: string;
  detail: string;
  impactAmount?: number;
}

export interface BudgetAnalysis {
  salary: number;
  totalAllocated: number;
  unallocated: number; // salary - totalAllocated (can be negative if over-allocated)
  unallocatedPercent: number;
  buckets: Record<BucketType, BucketAnalysis>;
  recommendations: Recommendation[];
  healthStatus: 'balanced' | 'needs_adjustment' | 'deficit' | 'incomplete';
  healthLabel: string;
  emergencyFund3Months: number;
  emergencyFund6Months: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  extractedBudget?: {
    salary?: number;
    currency?: CurrencyCode;
    items: Array<{ name: string; amount: number; bucket: BucketType }>;
  };
}
