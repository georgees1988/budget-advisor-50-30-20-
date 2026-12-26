import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeBudget,
  buildBudgetContextSummary,
  formatItemCount,
  formatSignedMoney,
  SAMPLE_EXPENSES,
  SAMPLE_SALARY,
} from './budget';
import type { ExpenseItem } from '../types/budget';

test('formatSignedMoney never renders negative zero and defaults to EGP', () => {
  assert.equal(formatSignedMoney(-0), '0 ج.م');
  assert.equal(formatSignedMoney(0, 'SAR'), '0 ر.س');
  assert.equal(formatSignedMoney(250, 'SAR'), '+250 ر.س');
  assert.equal(formatSignedMoney(-250, 'SAR'), '-250 ر.س');
});

test('formatItemCount formats Arabic singular, dual, and plural labels', () => {
  assert.equal(formatItemCount(0), 'لا توجد بنود');
  assert.equal(formatItemCount(1), 'بند واحد مسجل');
  assert.equal(formatItemCount(2), 'بندان مسجلان');
  assert.equal(formatItemCount(4), '4 بنود مسجلة');
});

test('analyzeBudget returns incomplete state when salary is zero or negative', () => {
  const result = analyzeBudget(0, SAMPLE_EXPENSES, 'SAR');
  assert.equal(result.salary, 0);
  assert.equal(result.healthStatus, 'incomplete');
  assert.equal(result.buckets.needs.targetAmount, 0);
  assert.equal(result.buckets.needs.actualPercent, 0);
});

test('analyzeBudget computes exact 50/30/20 targets and actual percentages', () => {
  const items: ExpenseItem[] = [
    { id: '1', name: 'إيجار', amount: 5000, bucket: 'needs' },
    { id: '2', name: 'ترفيه', amount: 3000, bucket: 'wants' },
    { id: '3', name: 'ادخار', amount: 2000, bucket: 'savings' },
  ];

  const result = analyzeBudget(10000, items, 'SAR');
  assert.equal(result.healthStatus, 'balanced');
  assert.equal(result.totalAllocated, 10000);
  assert.equal(result.unallocated, 0);
  assert.equal(result.buckets.needs.targetAmount, 5000);
  assert.equal(result.buckets.needs.actualPercent, 50);
  assert.equal(result.buckets.wants.actualPercent, 30);
  assert.equal(result.buckets.savings.actualPercent, 20);
  assert.equal(result.buckets.needs.status, 'balanced');
  assert.equal(result.buckets.wants.status, 'balanced');
  assert.equal(result.buckets.savings.status, 'balanced');
});

test('analyzeBudget flags overspending in wants and shortfall in savings', () => {
  const result = analyzeBudget(SAMPLE_SALARY, SAMPLE_EXPENSES, 'SAR');
  // Sample: needs=6750 (56.3%), wants=3950 (32.9%), savings=1300 (10.8%)
  assert.equal(result.healthStatus, 'needs_adjustment');
  assert.equal(result.buckets.needs.actualAmount, 6750);
  assert.equal(result.buckets.needs.status, 'over');
  assert.equal(result.buckets.wants.actualAmount, 3950);
  assert.equal(result.buckets.wants.status, 'over');
  assert.equal(result.buckets.savings.actualAmount, 1300);
  assert.equal(result.buckets.savings.status, 'under');
  assert.equal(result.buckets.savings.differenceAmount, -1100);
  assert.ok(result.recommendations.some((r) => r.id === 'rec-wants-over'));
  assert.ok(result.recommendations.some((r) => r.id === 'rec-savings-gap'));
});

test('analyzeBudget detects budget deficit when expenses exceed salary', () => {
  const items: ExpenseItem[] = [
    { id: '1', name: 'إيجار', amount: 6000, bucket: 'needs' },
    { id: '2', name: 'مطاعم', amount: 5000, bucket: 'wants' },
  ];
  const result = analyzeBudget(9000, items, 'EGP');
  assert.equal(result.healthStatus, 'deficit');
  assert.equal(result.unallocated, -2000);
  assert.ok(result.recommendations.some((r) => r.id === 'rec-deficit'));
});

test('buildBudgetContextSummary includes salary, buckets, and item details', () => {
  const items: ExpenseItem[] = [
    { id: '1', name: 'إيجار', amount: 4000, bucket: 'needs' },
  ];
  const analysis = analyzeBudget(10000, items, 'SAR');
  const summary = buildBudgetContextSummary(10000, 'SAR', items, analysis);
  assert.match(summary, /10000/);
  assert.match(summary, /إيجار/);
  assert.match(summary, /الاحتياجات الضرورية/);
});
