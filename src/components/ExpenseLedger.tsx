import { useState } from 'react';
import { Check, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import type { BucketType, CurrencyCode, ExpenseItem } from '../types/budget';
import { BUCKET_META, CURRENCIES, formatMoney } from '../utils/budget';

interface ExpenseLedgerProps {
  items: ExpenseItem[];
  currency: CurrencyCode;
  onAddItem: (item: Omit<ExpenseItem, 'id'>) => void;
  onUpdateItem: (id: string, updates: Partial<Omit<ExpenseItem, 'id'>>) => void;
  onDeleteItem: (id: string) => void;
  onLoadSample: () => void;
}

type FilterOption = 'all' | BucketType;

export function ExpenseLedger({
  items,
  currency,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onLoadSample,
}: ExpenseLedgerProps) {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [bucket, setBucket] = useState<BucketType>('needs');
  const [formError, setFormError] = useState<string | null>(null);

  const [filter, setFilter] = useState<FilterOption>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editBucket, setEditBucket] = useState<BucketType>('needs');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const numericAmount = Number(amount);

    if (!trimmedName) {
      setFormError('يرجى كتابة اسم المصروف أو البند (مثل: الإيجار أو البقالة).');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setFormError('يرجى إدخال مبلغ شهري صحيح أكبر من صفر.');
      return;
    }

    onAddItem({
      name: trimmedName,
      amount: Math.round(numericAmount),
      bucket,
    });
    setName('');
    setAmount('');
    setFormError(null);
  };

  const startEdit = (item: ExpenseItem) => {
    setEditingId(item.id);
    setEditName(item.name);
    setEditAmount(String(item.amount));
    setEditBucket(item.bucket);
  };

  const saveEdit = (id: string) => {
    const trimmed = editName.trim();
    const num = Number(editAmount);
    if (!trimmed || !Number.isFinite(num) || num <= 0) return;
    onUpdateItem(id, {
      name: trimmed,
      amount: Math.round(num),
      bucket: editBucket,
    });
    setEditingId(null);
  };

  const filteredItems = items.filter((item) => {
    const matchesBucket = filter === 'all' || item.bucket === filter;
    const matchesQuery =
      !searchQuery.trim() ||
      item.name.toLowerCase().includes(searchQuery.trim().toLowerCase());
    return matchesBucket && matchesQuery;
  });

  const bucketDotColor: Record<BucketType, string> = {
    needs: 'bg-teal-700',
    wants: 'bg-amber-500',
    savings: 'bg-emerald-600',
  };

  return (
    <section
      id="ledger-section"
      aria-labelledby="ledger-heading"
      className="rounded-xl border border-slate-200 bg-white p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="ledger-heading" className="font-display text-lg font-bold text-slate-900">
            توزيع المصاريف والمدخرات الحالية
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            أضف التزاماتك الشهرية تحت الاحتياجات (50%)، الرغبات (30%)، أو المدخرات والاستثمار (20%).
          </p>
        </div>

        <div className="relative w-full sm:w-56">
          <label htmlFor="expense-search" className="sr-only">
            ابحث في المصاريف
          </label>
          <Search
            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="expense-search"
            type="search"
            placeholder="بحث في البنود..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-9 pl-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Add item form */}
      <form onSubmit={handleSubmit} className="mt-5 border-t border-slate-100 pt-5" noValidate>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <label htmlFor="expense-name-input" className="block text-xs font-semibold text-slate-700">
              اسم البند
            </label>
            <input
              id="expense-name-input"
              type="text"
              placeholder="مثال: إيجار الشقة، اشتراك النادي..."
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (formError) setFormError(null);
              }}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
            />
          </div>

          <div className="sm:col-span-3">
            <label htmlFor="expense-amount-input" className="block text-xs font-semibold text-slate-700">
              المبلغ ({CURRENCIES[currency].symbol})
            </label>
            <input
              id="expense-amount-input"
              type="number"
              min="1"
              step="10"
              inputMode="numeric"
              placeholder="0"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                if (formError) setFormError(null);
              }}
              className="font-num mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="expense-bucket-select" className="block text-xs font-semibold text-slate-700">
              التصنيف
            </label>
            <select
              id="expense-bucket-select"
              value={bucket}
              onChange={(e) => setBucket(e.target.value as BucketType)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm font-medium text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
            >
              <option value="needs">الاحتياجات (50%)</option>
              <option value="wants">الرغبات (30%)</option>
              <option value="savings">المدخرات (20%)</option>
            </select>
          </div>

          <div className="sm:col-span-2 flex items-end">
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>إضافة</span>
            </button>
          </div>
        </div>

        {formError && (
          <p role="alert" className="mt-2 text-xs font-medium text-rose-700">
            {formError}
          </p>
        )}
      </form>

      {/* Segmented filter tabs */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="تصفية البنود حسب الفئة"
          className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1"
        >
          {(
            [
              { id: 'all', label: `الكل (${items.length})` },
              {
                id: 'needs',
                label: `الاحتياجات (${items.filter((i) => i.bucket === 'needs').length})`,
              },
              {
                id: 'wants',
                label: `الرغبات (${items.filter((i) => i.bucket === 'wants').length})`,
              },
              {
                id: 'savings',
                label: `المدخرات (${items.filter((i) => i.bucket === 'savings').length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Items list */}
      <div className="mt-4 border-t border-slate-100">
        {items.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm font-medium text-slate-700">
              لم تضف أي مصاريف بعد إلى سجل الميزانية.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              أضف مصروفك الأول من النموذج أعلاه أو حمّل المثال التوضيحي لتجربة التحليل فورًا.
            </p>
            <button
              type="button"
              onClick={onLoadSample}
              className="mt-4 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 cursor-pointer"
            >
              تحميل مثال ميزانية جاهز
            </button>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-500">
            لا توجد بنود مطابقة لعبارة البحث أو الفلتر المحدد.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100" aria-label="قائمة بنود الميزانية">
            {filteredItems.map((item) => {
              const isEditing = editingId === item.id;
              return (
                <li key={item.id} className="py-3">
                  {isEditing ? (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 items-center">
                      <input
                        aria-label={`تعديل اسم ${item.name}`}
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="sm:col-span-5 rounded-md border border-slate-300 px-2.5 py-1.5 text-sm text-slate-900"
                      />
                      <input
                        aria-label={`تعديل مبلغ ${item.name}`}
                        type="number"
                        min="1"
                        value={editAmount}
                        onChange={(e) => setEditAmount(e.target.value)}
                        className="sm:col-span-3 font-num rounded-md border border-slate-300 px-2.5 py-1.5 text-sm font-semibold text-slate-900"
                      />
                      <select
                        aria-label={`تعديل فئة ${item.name}`}
                        value={editBucket}
                        onChange={(e) => setEditBucket(e.target.value as BucketType)}
                        className="sm:col-span-2 rounded-md border border-slate-300 px-2 py-1.5 text-xs font-medium text-slate-900"
                      >
                        <option value="needs">الاحتياجات</option>
                        <option value="wants">الرغبات</option>
                        <option value="savings">المدخرات</option>
                      </select>
                      <div className="sm:col-span-2 flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => saveEdit(item.id)}
                          aria-label={`حفظ تعديل ${item.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-teal-700 text-white hover:bg-teal-800 cursor-pointer"
                        >
                          <Check className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          aria-label={`إلغاء تعديل ${item.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="font-medium text-slate-900 truncate">{item.name}</div>
                        <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1.5">
                            <span
                              className={`h-2 w-2 rounded-xs ${bucketDotColor[item.bucket]}`}
                              aria-hidden="true"
                            />
                            <span>{BUCKET_META[item.bucket].shortLabel}</span>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{BUCKET_META[item.bucket].targetPercent}% قاعدة مستهدفة</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-num text-sm font-bold text-slate-900">
                          {formatMoney(item.amount, currency)}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            aria-label={`تعديل بند ${item.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteItem(item.id)}
                            aria-label={`حذف بند ${item.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
