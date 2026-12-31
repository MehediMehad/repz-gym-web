'use client';

import * as React from 'react';
import { format } from 'date-fns';
import { CreditCard, Pencil, Plus, Receipt, Trash2, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { Pagination } from '@/components/shared/Pagination';
import { StatCard } from '@/components/shared/StatCard';
import { TableSkeleton } from '@/components/shared/TableSkeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DatePicker } from '@/components/ui/date-picker';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MonthPicker } from '@/components/ui/month-picker';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { memberExpensesApi } from '@/features/member-expenses/api';
import { getApiErrorMessage } from '@/lib/api';
import { formatBdt } from '@/lib/format';
import type {
  MemberExpenseCategory,
  MemberExpenseItem,
  MemberExpenseListResponse,
} from '@/types/member-expenses';

const CATEGORY_OPTIONS: { value: MemberExpenseCategory; label: string }[] = [
  { value: 'GYM_FEE', label: 'Gym Fee' },
  { value: 'SUPPLEMENTS', label: 'Supplements' },
  { value: 'DIET_FOOD', label: 'Diet Food' },
  { value: 'GEAR', label: 'Gym Gear' },
  { value: 'TRANSPORT', label: 'Transport' },
  { value: 'OTHER', label: 'Other' },
];

const CATEGORY_LABEL = new Map(CATEGORY_OPTIONS.map((c) => [c.value, c.label]));

export default function MemberExpensesPage() {
  const [data, setData] = React.useState<MemberExpenseListResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [monthFilter, setMonthFilter] = React.useState(() => format(new Date(), 'yyyy-MM'));
  const [categoryFilter, setCategoryFilter] = React.useState('ALL');
  const [page, setPage] = React.useState(1);
  const PAGE_SIZE = 10;

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<MemberExpenseItem | null>(null);
  const [title, setTitle] = React.useState('');
  const [category, setCategory] = React.useState<MemberExpenseCategory>('SUPPLEMENTS');
  const [amount, setAmount] = React.useState('');
  const [expenseDate, setExpenseDate] = React.useState(() => format(new Date(), 'yyyy-MM-dd'));
  const [note, setNote] = React.useState('');
  const [saving, setSaving] = React.useState(false);

  const [deleteTarget, setDeleteTarget] = React.useState<MemberExpenseItem | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await memberExpensesApi.list({
        month: monthFilter || undefined,
        category: categoryFilter,
      });
      setData(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load your expenses.'));
    } finally {
      setLoading(false);
    }
  }, [monthFilter, categoryFilter]);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await memberExpensesApi.list({
          month: monthFilter || undefined,
          category: categoryFilter,
        });
        if (!active) return;
        setData(res.data);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Failed to load your expenses.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [monthFilter, categoryFilter]);

  function openAddModal() {
    setEditing(null);
    setTitle('');
    setCategory('SUPPLEMENTS');
    setAmount('');
    setExpenseDate(format(new Date(), 'yyyy-MM-dd'));
    setNote('');
    setModalOpen(true);
  }

  function openEditModal(item: MemberExpenseItem) {
    setEditing(item);
    setTitle(item.title);
    setCategory(item.category);
    setAmount(String(item.amount));
    setExpenseDate(item.expenseDate);
    setNote(item.note ?? '');
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (title.trim().length < 2 || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      toast.error('Enter a valid expense title and positive amount.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        category,
        amount: numericAmount,
        expenseDate,
        note: note.trim() || null,
      };
      if (editing) {
        await memberExpensesApi.update(editing.id, payload);
        toast.success('Expense updated.');
      } else {
        await memberExpensesApi.create(payload);
        toast.success('Expense added.');
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save expense.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await memberExpensesApi.remove(deleteTarget.id);
      toast.success('Expense deleted.');
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete expense.'));
    } finally {
      setDeleting(false);
    }
  }

  const categoryEntries = React.useMemo(() => {
    const entries = Object.entries(data?.summary.byCategory ?? {});
    entries.sort((a, b) => b[1] - a[1]);
    return entries;
  }, [data]);

  const personalTotal = data?.summary.personalTotal ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Fitness Expenses"
        description="Track your personal spending on supplements, diet food, gear, and gym fees."
        actions={
          <Button onClick={openAddModal}>
            <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Add Expense
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Personal Expenses"
          value={formatBdt(personalTotal)}
          icon={<Receipt className="h-4 w-4" aria-hidden="true" />}
          tone="warning"
        />
        <StatCard
          label="Gym Fees Paid"
          value={formatBdt(data?.summary.gymFeesPaid ?? 0)}
          icon={<CreditCard className="h-4 w-4" aria-hidden="true" />}
          tone="success"
        />
        <StatCard
          label="Total Fitness Spend"
          value={formatBdt(data?.summary.totalFitnessSpend ?? 0)}
          icon={<Wallet className="h-4 w-4" aria-hidden="true" />}
          tone="primary"
        />
      </div>

      {categoryEntries.length > 0 && personalTotal > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Spending by Category</CardTitle>
            <CardDescription>Breakdown of your manually logged expenses.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {categoryEntries.map(([cat, value]) => {
              const pct = Math.round((value / personalTotal) * 100);
              return (
                <div key={cat} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">
                      {CATEGORY_LABEL.get(cat as MemberExpenseCategory) ?? cat}
                    </span>
                    <span className="font-semibold">
                      {formatBdt(value)}{' '}
                      <span className="text-muted-foreground font-normal">{pct}%</span>
                    </span>
                  </div>
                  <div className="bg-muted h-2 w-full overflow-hidden rounded-full">
                    <div
                      className="bg-primary h-full rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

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
                {CATEGORY_OPTIONS.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <TableSkeleton rows={4} columns={5} />
          ) : error ? (
            <ErrorState message={error} onRetry={() => void loadData()} />
          ) : !data || data.items.length === 0 ? (
            <EmptyState
              title="No expenses found"
              description="Log your supplements, diet food, or gear spending to track your fitness budget."
              action={
                <Button onClick={openAddModal}>
                  <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  Add First Expense
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-muted-foreground border-b text-xs uppercase">
                  <tr>
                    <th className="py-3 pr-4 font-medium">Title</th>
                    <th className="py-3 pr-4 font-medium">Category</th>
                    <th className="py-3 pr-4 font-medium">Date</th>
                    <th className="py-3 pr-4 text-right font-medium">Amount</th>
                    <th className="py-3 text-right font-medium">Action</th>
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
                        <Badge variant="secondary">
                          {CATEGORY_LABEL.get(item.category) ?? item.category}
                        </Badge>
                      </td>
                      <td className="text-muted-foreground py-3 pr-4 text-xs">
                        {item.expenseDate}
                      </td>
                      <td className="py-3 pr-4 text-right font-semibold">
                        {formatBdt(item.amount)}
                      </td>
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
        title={editing ? 'Edit Expense' : 'Add Personal Expense'}
        description="Track your own fitness spending (only visible to you)."
        className="max-w-lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="me-title">Title *</Label>
            <Input
              id="me-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Whey Protein 2kg"
              required
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="me-cat">Category *</Label>
              <Select
                value={category}
                onValueChange={(v) => setCategory(v as MemberExpenseCategory)}
              >
                <SelectTrigger id="me-cat">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORY_OPTIONS.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="me-amount">Amount (BDT) *</Label>
              <Input
                id="me-amount"
                type="number"
                min={1}
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="3500"
                required
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Expense Date *</Label>
            <DatePicker value={expenseDate} onChange={setExpenseDate} className="w-full" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="me-note">Note (optional)</Label>
            <Textarea
              id="me-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Shop name or extra details..."
              rows={2}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Expense'}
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
            ? `Delete "${deleteTarget.title}" (${formatBdt(deleteTarget.amount)})?`
            : undefined
        }
        className="max-w-md"
      >
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeleteTarget(null)}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={() => void handleDelete()} disabled={deleting}>
            {deleting ? 'Deleting...' : 'Delete'}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
