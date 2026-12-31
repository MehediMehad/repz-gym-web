'use client';

import * as React from 'react';
import { format } from 'date-fns';
import { Pencil, Plus, Receipt, Trash2, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/components/auth/AuthProvider';
import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { Pagination } from '@/components/shared/Pagination';
import { StatCard } from '@/components/shared/StatCard';
import { TableSkeleton } from '@/components/shared/TableSkeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DatePicker } from '@/components/ui/date-picker';
import { MonthPicker } from '@/components/ui/month-picker';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { expensesApi } from '@/features/expenses/api';
import { getApiErrorMessage } from '@/lib/api';
import { formatBdt } from '@/lib/format';
import type { ExpenseCategory, ExpenseItem, ExpenseListResponse } from '@/types/phase5';
import type { PaymentMethod } from '@/types/core';

const CATEGORIES: ExpenseCategory[] = [
  'RENT',
  'UTILITY',
  'SALARY',
  'MAINTENANCE',
  'MARKETING',
  'EQUIPMENT',
  'OTHER',
];

const PAYMENT_METHODS: PaymentMethod[] = ['CASH', 'BKASH', 'NAGAD'];

function getCurrentMonth(): string {
  return format(new Date(), 'yyyy-MM');
}

function getTodayDateString(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export default function AdminExpensesPage() {
  const { user } = useAuth();
  const isOwner = user?.role === 'OWNER';

  const [data, setData] = React.useState<ExpenseListResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [categoryFilter, setCategoryFilter] = React.useState<string>('ALL');
  const [monthFilter, setMonthFilter] = React.useState<string>(getCurrentMonth());
  const [page, setPage] = React.useState(1);
  const PAGE_SIZE = 10;

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<ExpenseItem | null>(null);
  const [title, setTitle] = React.useState('');
  const [category, setCategory] = React.useState<ExpenseCategory>('UTILITY');
  const [amount, setAmount] = React.useState('');
  const [paymentMethod, setPaymentMethod] = React.useState<PaymentMethod>('CASH');
  const [expenseDate, setExpenseDate] = React.useState<string>(getTodayDateString());
  const [note, setNote] = React.useState('');
  const [saving, setSaving] = React.useState(false);

  const [deleteTarget, setDeleteTarget] = React.useState<ExpenseItem | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const loadExpenses = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await expensesApi.list({
        category: categoryFilter,
        month: monthFilter || undefined,
      });
      setData(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load expenses.'));
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, monthFilter]);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await expensesApi.list({
          category: categoryFilter,
          month: monthFilter || undefined,
        });
        if (!active) return;
        setData(res.data);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Failed to load expenses.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [categoryFilter, monthFilter]);

  function openAddModal() {
    setEditing(null);
    setTitle('');
    setCategory('UTILITY');
    setAmount('');
    setPaymentMethod('CASH');
    setExpenseDate(getTodayDateString());
    setNote('');
    setModalOpen(true);
  }

  function openEditModal(item: ExpenseItem) {
    setEditing(item);
    setTitle(item.title);
    setCategory(item.category);
    setAmount(String(item.amount));
    setPaymentMethod(item.paymentMethod);
    setExpenseDate(item.expenseDate);
    setNote(item.note ?? '');
    setModalOpen(true);
  }

  async function handleSaveExpense(e: React.FormEvent) {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!title.trim() || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      toast.error('Enter a valid expense title and positive amount.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        category,
        amount: numericAmount,
        paymentMethod,
        expenseDate,
        note: note.trim() || null,
      };
      if (editing) {
        await expensesApi.update(editing.id, payload);
        toast.success('Expense updated.');
      } else {
        await expensesApi.create(payload);
        toast.success('Expense recorded.');
      }
      setModalOpen(false);
      await loadExpenses();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save expense.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteExpense() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await expensesApi.remove(deleteTarget.id);
      toast.success('Expense deleted.');
      setDeleteTarget(null);
      await loadExpenses();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete expense.'));
    } finally {
      setDeleting(false);
    }
  }

  const topCategory = React.useMemo(() => {
    const entries = Object.entries(data?.summary.byCategory ?? {});
    if (entries.length === 0) return '—';
    entries.sort((a, b) => b[1] - a[1]);
    return `${entries[0][0]} (${formatBdt(entries[0][1])})`;
  }, [data]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Expenses"
        description="Track rent, utilities, salaries, maintenance, and other Repz Gym costs."
        actions={
          <Button onClick={openAddModal}>
            <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Add Expense
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Expenses"
          value={formatBdt(data?.summary.totalAmount ?? 0)}
          icon={<Wallet className="h-4 w-4" aria-hidden="true" />}
          tone="danger"
        />
        <StatCard
          label="Records Count"
          value={data?.summary.count ?? 0}
          icon={<Receipt className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard label="Top Category" value={topCategory} tone="warning" />
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base">Expense Ledger</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <MonthPicker
              value={monthFilter}
              onChange={(m) => {
                setMonthFilter(m);
                setPage(1);
              }}
            />
            <Select
              value={categoryFilter}
              onValueChange={(c) => {
                setCategoryFilter(c);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-40" aria-label="Filter by category">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Categories</SelectItem>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <TableSkeleton rows={5} columns={6} />
          ) : error ? (
            <ErrorState message={error} onRetry={() => void loadExpenses()} />
          ) : !data || data.items.length === 0 ? (
            <EmptyState
              title="No expenses found"
              description="Record an expense or adjust the month/category filters."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-muted-foreground border-b text-xs uppercase">
                  <tr>
                    <th className="py-3 pr-4 font-medium">Title</th>
                    <th className="py-3 pr-4 font-medium">Category</th>
                    <th className="py-3 pr-4 font-medium">Date</th>
                    <th className="py-3 pr-4 font-medium">Method</th>
                    <th className="py-3 pr-4 font-medium">Recorded By</th>
                    <th className="py-3 pr-4 text-right font-medium">Amount</th>
                    {isOwner && <th className="py-3 text-right font-medium">Action</th>}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {data.items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((item) => (
                    <tr key={item.id} className="hover:bg-muted/30">
                      <td className="py-3 pr-4">
                        <p className="font-medium">{item.title}</p>
                        {item.note && (
                          <p className="text-muted-foreground max-w-xs truncate text-xs">
                            {item.note}
                          </p>
                        )}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant="secondary">{item.category}</Badge>
                      </td>
                      <td className="text-muted-foreground py-3 pr-4 text-xs">
                        {item.expenseDate}
                      </td>
                      <td className="py-3 pr-4 text-xs">{item.paymentMethod}</td>
                      <td className="text-muted-foreground py-3 pr-4 text-xs">
                        {item.recordedBy.fullName}
                      </td>
                      <td className="text-destructive py-3 pr-4 text-right font-semibold">
                        {formatBdt(item.amount)}
                      </td>
                      {isOwner && (
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              size="icon"
                              variant="ghost"
                              aria-label="Edit expense"
                              onClick={() => openEditModal(item)}
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              aria-label="Delete expense"
                              onClick={() => setDeleteTarget(item)}
                            >
                              <Trash2 className="text-destructive h-4 w-4" aria-hidden="true" />
                            </Button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
              <Pagination
                page={page}
                totalItems={data.items.length}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
              />
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editing ? 'Edit Expense' : 'Record Expense'}
        description="Log an operational expense for accurate Net Profit tracking."
        className="max-w-xl"
      >
        <form onSubmit={handleSaveExpense} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="exp-title">Title *</Label>
            <Input
              id="exp-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Monthly Electricity Bill"
              required
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="exp-category">Category *</Label>
              <Select value={category} onValueChange={(val) => setCategory(val as ExpenseCategory)}>
                <SelectTrigger id="exp-category">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="exp-amount">Amount (BDT) *</Label>
              <Input
                id="exp-amount"
                type="number"
                min={1}
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="5000"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="exp-method">Payment Method *</Label>
              <Select
                value={paymentMethod}
                onValueChange={(val) => setPaymentMethod(val as PaymentMethod)}
              >
                <SelectTrigger id="exp-method">
                  <SelectValue placeholder="Select method" />
                </SelectTrigger>
                <SelectContent>
                  {PAYMENT_METHODS.map((m) => (
                    <SelectItem key={m} value={m}>
                      {m}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Expense Date *</Label>
              <DatePicker value={expenseDate} onChange={setExpenseDate} className="w-full" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="exp-note">Note (optional)</Label>
            <Textarea
              id="exp-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Receipt reference or vendor details..."
              rows={2}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Record Expense'}
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete Expense"
        description={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.title}" (${formatBdt(deleteTarget.amount)})?`
            : undefined
        }
        className="max-w-md"
      >
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeleteTarget(null)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={() => void handleDeleteExpense()}
            disabled={deleting}
          >
            {deleting ? 'Deleting...' : 'Delete'}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
