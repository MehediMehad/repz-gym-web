'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Eye,
  Loader2,
  Mail,
  MailCheck,
  MailX,
  Phone,
  Search,
  UserX,
} from 'lucide-react';
import { toast } from 'sonner';
import { Pagination } from '@/components/shared/Pagination';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ApiClientError, apiRequest } from '@/lib/api';

type InactivityBucket = 'ALL' | 'GENTLE_3D' | 'GENTLE_7D' | 'CHECKIN_14D' | 'WINBACK_30D';
type MailStatusFilter = 'ALL' | 'SENT' | 'FAILED' | 'NOT_SENT';

interface RecoveryEmailInfo {
  status: 'SENT' | 'FAILED' | 'PENDING';
  templateKey: string;
  recipient: string;
  sentAt: string;
  errorMessage: string | null;
  subject: string | null;
  bucket: string | null;
  bodyPreview: string | null;
}

interface InactiveMemberItem {
  id: string;
  memberCode: string;
  fullName: string;
  phone: string;
  email: string;
  status: string;
  planName: string | null;
  trainerName: string | null;
  lastCheckInDate: string | null;
  daysInactive: number;
  inactivityBucket: 'GENTLE_3D' | 'GENTLE_7D' | 'CHECKIN_14D' | 'WINBACK_30D';
  lastRecoveryEmail: RecoveryEmailInfo | null;
}

interface InactiveMembersResponse {
  summary: {
    totalInactive: number;
    gentle3d: number;
    gentle7d: number;
    checkin14d: number;
    winback30d: number;
    emailsSent: number;
    emailsFailed: number;
  };
  items: InactiveMemberItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

function getBucketBadge(bucket: InactiveMemberItem['inactivityBucket']) {
  if (bucket === 'WINBACK_30D') {
    return (
      <Badge variant="outline" className="border-red-500/40 bg-red-500/10 text-red-400">
        30+ Days
      </Badge>
    );
  }
  if (bucket === 'CHECKIN_14D') {
    return (
      <Badge variant="outline" className="border-amber-500/40 bg-amber-500/10 text-amber-400">
        14–29 Days
      </Badge>
    );
  }
  if (bucket === 'GENTLE_3D') {
    return (
      <Badge variant="outline" className="border-cyan-500/40 bg-cyan-500/10 text-cyan-400">
        3–6 Days
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="border-blue-500/40 bg-blue-500/10 text-blue-400">
      7–13 Days
    </Badge>
  );
}

function getFallbackEmailContent(member: InactiveMemberItem) {
  const email = member.lastRecoveryEmail;
  if (!email) return { subject: '—', preview: 'No recovery email has been sent yet.' };

  if (email.subject && email.bodyPreview) {
    return { subject: email.subject, preview: email.bodyPreview };
  }

  const bucket = email.bucket ?? member.inactivityBucket;
  if (bucket === 'WINBACK_30D') {
    return {
      subject: '[Repz Gym] আমরা আপনাকে মিস করছি — নতুন করে শুরু করুন!',
      preview: `প্রায় ${member.daysInactive} দিন হয়ে গেল আপনার সাথে জিমে দেখা নেই! ফিটনেসে ফিরে আসার সেরা সময় এখনই — আবার নতুন করে শুরু করুন।`,
    };
  }
  if (bucket === 'CHECKIN_14D') {
    return {
      subject: `[Repz Gym] প্রিয় ${member.fullName}, সবকিছু ঠিক আছে তো?`,
      preview: `গত ${member.daysInactive} দিন ধরে আপনি জিমে আসেননি। কোনো সমস্যা বা সময় সংকট থাকলে আমাদের ট্রেইনারের সাথে কথা বলে সহজ একটি রুটিন সাজিয়ে নিতে পারেন।`,
    };
  }
  if (bucket === 'GENTLE_3D') {
    return {
      subject: '[Repz Gym] ৩+ দিন হয়ে গেল — আজই ওয়ার্কআউট হয়ে যাক!',
      preview: `গত ${member.daysInactive} দিন ধরে আপনাকে জিমে দেখিনি। মোমেন্টাম ধরে রাখতে আজই একটি সেশন করে ফেলুন — আমরা আপনার অপেক্ষায় আছি!`,
    };
  }
  return {
    subject: '[Repz Gym] এই সপ্তাহে আপনাকে জিমে দেখিনি — ফিরে আসুন!',
    preview: `গত ${member.daysInactive} দিন ধরে আপনাকে Repz Gym-এ দেখা যায়নি। আপনার ফিটনেস ধারাবাহিকতা ধরে রাখতে আজই একটি হালকা সেশন দিয়ে আবার শুরু করুন!`,
  };
}

function formatDateTime(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-BD', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function AdminInactiveMembersPage() {
  const [data, setData] = useState<InactiveMembersResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [bucket, setBucket] = useState<InactivityBucket>('ALL');
  const [mailStatus, setMailStatus] = useState<MailStatusFilter>('ALL');
  const [page, setPage] = useState(1);
  const [mailModalTarget, setMailModalTarget] = useState<InactiveMemberItem | null>(null);
  const PAGE_SIZE = 15;

  const loadData = useCallback(
    async (
      targetPage = page,
      targetBucket = bucket,
      targetMailStatus = mailStatus,
      targetSearch = search
    ) => {
      try {
        const params = new URLSearchParams({
          days: '3',
          bucket: targetBucket,
          mailStatus: targetMailStatus,
          page: String(targetPage),
          limit: String(PAGE_SIZE),
        });
        if (targetSearch.trim()) {
          params.set('search', targetSearch.trim());
        }
        const res = await apiRequest<InactiveMembersResponse>(
          `/members/inactive?${params.toString()}`
        );
        setData(res.data);
      } catch (err) {
        toast.error(err instanceof ApiClientError ? err.message : 'Failed to load inactive members.');
      } finally {
        setIsLoading(false);
      }
    },
    [bucket, mailStatus, page, search]
  );

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const params = new URLSearchParams({
          days: '3',
          bucket,
          mailStatus,
          page: String(page),
          limit: String(PAGE_SIZE),
        });
        if (search.trim()) {
          params.set('search', search.trim());
        }
        const res = await apiRequest<InactiveMembersResponse>(
          `/members/inactive?${params.toString()}`
        );
        if (active) setData(res.data);
      } catch (err) {
        if (active) {
          toast.error(err instanceof ApiClientError ? err.message : 'Failed to load inactive members.');
        }
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, bucket, mailStatus]);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    void loadData(1, bucket, mailStatus, search);
  }

  function handleBucketSelect(next: InactivityBucket) {
    setBucket(next);
    setPage(1);
  }

  const summary = data?.summary ?? {
    totalInactive: 0,
    gentle3d: 0,
    gentle7d: 0,
    checkin14d: 0,
    winback30d: 0,
    emailsSent: 0,
    emailsFailed: 0,
  };
  const items = data?.items ?? [];
  const totalItems = data?.pagination.total ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Inactive Members</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Members who have not checked in for 3+ days (frozen and cancelled memberships are
          excluded). Track recovery emails and follow up directly.
        </p>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="bg-card rounded-xl border p-4">
          <div className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
            <UserX className="h-4 w-4" aria-hidden="true" />
            Total Inactive (3+d)
          </div>
          <p className="mt-2 text-2xl font-bold">{summary.totalInactive}</p>
          <p className="text-muted-foreground mt-1 text-xs">
            {summary.emailsSent} emailed · {summary.emailsFailed} failed
          </p>
        </div>

        <div className="bg-card rounded-xl border p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-cyan-400">
            <Mail className="h-4 w-4" aria-hidden="true" />
            3–6 Days (Early)
          </div>
          <p className="mt-2 text-2xl font-bold">{summary.gentle3d}</p>
          <p className="text-muted-foreground mt-1 text-xs">Early nudge reminder</p>
        </div>

        <div className="bg-card rounded-xl border p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-blue-400">
            <Mail className="h-4 w-4" aria-hidden="true" />
            7–13 Days (Gentle)
          </div>
          <p className="mt-2 text-2xl font-bold">{summary.gentle7d}</p>
          <p className="text-muted-foreground mt-1 text-xs">Light check-in reminder</p>
        </div>

        <div className="bg-card rounded-xl border p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-amber-400">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            14–29 Days (At Risk)
          </div>
          <p className="mt-2 text-2xl font-bold">{summary.checkin14d}</p>
          <p className="text-muted-foreground mt-1 text-xs">Consider calling them</p>
        </div>

        <div className="bg-card rounded-xl border p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-red-400">
            <UserX className="h-4 w-4" aria-hidden="true" />
            30+ Days (Win-back)
          </div>
          <p className="mt-2 text-2xl font-bold">{summary.winback30d}</p>
          <p className="text-muted-foreground mt-1 text-xs">High churn risk</p>
        </div>
      </div>

      {/* Filters & Table */}
      <Card>
        <CardHeader className="gap-4 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base">Follow-up List</CardTitle>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search
                className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
                aria-hidden="true"
              />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, code, phone..."
                className="w-full pl-9 sm:w-64"
              />
            </form>

            <Select value={bucket} onValueChange={(v) => handleBucketSelect(v as InactivityBucket)}>
              <SelectTrigger className="w-full sm:w-44">
                <SelectValue placeholder="Inactive Period" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Inactive (3+d)</SelectItem>
                <SelectItem value="GENTLE_3D">3–6 Days (Early)</SelectItem>
                <SelectItem value="GENTLE_7D">7–13 Days (Gentle)</SelectItem>
                <SelectItem value="CHECKIN_14D">14–29 Days (At Risk)</SelectItem>
                <SelectItem value="WINBACK_30D">30+ Days (Win-back)</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={mailStatus}
              onValueChange={(v) => {
                setMailStatus(v as MailStatusFilter);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-full sm:w-44">
                <SelectValue placeholder="Email Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Email Status</SelectItem>
                <SelectItem value="SENT">Email Sent</SelectItem>
                <SelectItem value="FAILED">Email Failed</SelectItem>
                <SelectItem value="NOT_SENT">Not Sent Yet</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>

        <CardContent>
          {isLoading ? (
            <div className="text-muted-foreground flex items-center justify-center py-12 text-sm">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              Loading inactive members...
            </div>
          ) : items.length === 0 ? (
            <div className="text-muted-foreground rounded-lg border border-dashed py-12 text-center text-sm">
              No inactive members match the current filters.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[880px] text-left text-sm">
                  <thead>
                    <tr className="text-muted-foreground border-b text-xs uppercase">
                      <th className="pr-4 pb-3 font-medium">Member</th>
                      <th className="pr-4 pb-3 font-medium">Phone</th>
                      <th className="pr-4 pb-3 font-medium">Plan / Trainer</th>
                      <th className="pr-4 pb-3 font-medium">Last Check-in</th>
                      <th className="pr-4 pb-3 font-medium">Inactive</th>
                      <th className="pr-4 pb-3 font-medium">Email Status</th>
                      <th className="pb-3 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {items.map((member) => {
                      const mail = member.lastRecoveryEmail;
                      return (
                        <tr key={member.id} className="align-middle">
                          <td className="py-3 pr-4">
                            <p className="font-medium">{member.fullName}</p>
                            <p className="text-muted-foreground font-mono text-xs">
                              {member.memberCode}
                            </p>
                          </td>
                          <td className="py-3 pr-4">
                            <a
                              href={`tel:${member.phone}`}
                              className="text-foreground hover:text-primary inline-flex items-center gap-1.5 font-mono text-xs"
                            >
                              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                              {member.phone}
                            </a>
                          </td>
                          <td className="py-3 pr-4 text-xs">
                            <p className="font-medium">{member.planName ?? '—'}</p>
                            <p className="text-muted-foreground">
                              {member.trainerName ?? 'No trainer'}
                            </p>
                          </td>
                          <td className="text-muted-foreground py-3 pr-4 text-xs">
                            {member.lastCheckInDate ?? 'Never'}
                          </td>
                          <td className="py-3 pr-4">
                            <div className="flex flex-col items-start gap-1">
                              {getBucketBadge(member.inactivityBucket)}
                              <span className="text-muted-foreground text-[11px]">
                                {member.daysInactive} days
                              </span>
                            </div>
                          </td>
                          <td className="py-3 pr-4">
                            {!mail ? (
                              <Badge variant="outline" className="text-muted-foreground">
                                Not Sent
                              </Badge>
                            ) : mail.status === 'SENT' ? (
                              <div className="flex flex-col items-start gap-1">
                                <Badge
                                  variant="outline"
                                  className="border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                                >
                                  <MailCheck className="mr-1 h-3 w-3" aria-hidden="true" />
                                  Sent
                                </Badge>
                                <span className="text-muted-foreground text-[11px]">
                                  {formatDateTime(mail.sentAt)}
                                </span>
                              </div>
                            ) : (
                              <div className="flex flex-col items-start gap-1">
                                <Badge
                                  variant="outline"
                                  className="border-red-500/40 bg-red-500/10 text-red-400"
                                >
                                  <MailX className="mr-1 h-3 w-3" aria-hidden="true" />
                                  {mail.status}
                                </Badge>
                                <span className="text-muted-foreground text-[11px]">
                                  {formatDateTime(mail.sentAt)}
                                </span>
                              </div>
                            )}
                          </td>
                          <td className="py-3 text-right">
                            <div className="inline-flex items-center justify-end gap-2">
                              {mail && (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setMailModalTarget(member)}
                                >
                                  <Mail className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                                  View Mail
                                </Button>
                              )}
                              <Button asChild variant="outline" size="sm">
                                <Link href={`/admin/members/${member.id}`}>
                                  <Eye className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                                  View
                                </Link>
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <Pagination
                page={page}
                totalItems={totalItems}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Email Details Modal */}
      <Dialog
        open={Boolean(mailModalTarget)}
        onOpenChange={(open) => {
          if (!open) setMailModalTarget(null);
        }}
        title="Recovery Email Details"
        description={
          mailModalTarget
            ? `${mailModalTarget.fullName} (${mailModalTarget.memberCode})`
            : undefined
        }
        className="max-w-xl"
      >
        {mailModalTarget &&
          mailModalTarget.lastRecoveryEmail &&
          (() => {
            const mail = mailModalTarget.lastRecoveryEmail;
            const content = getFallbackEmailContent(mailModalTarget);
            return (
              <div className="space-y-4 text-sm">
                <div className="bg-muted/40 grid grid-cols-1 gap-3 rounded-lg border p-4 sm:grid-cols-2">
                  <div>
                    <p className="text-muted-foreground text-xs">Recipient</p>
                    <p className="font-mono text-xs break-all">{mail.recipient}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground text-xs">Status</p>
                    <p
                      className={
                        mail.status === 'SENT'
                          ? 'font-semibold text-emerald-400'
                          : 'font-semibold text-red-400'
                      }
                    >
                      {mail.status}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground text-xs">Sent / Logged At</p>
                    <p className="text-xs">{formatDateTime(mail.sentAt)}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground text-xs">Template</p>
                    <p className="font-mono text-xs">{mail.templateKey}</p>
                  </div>
                </div>

                {mail.errorMessage && (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
                    <p className="mb-1 font-semibold">Error Details</p>
                    <p className="break-words">{mail.errorMessage}</p>
                  </div>
                )}

                <div className="space-y-2 rounded-lg border p-4">
                  <div>
                    <p className="text-muted-foreground text-xs">Subject</p>
                    <p className="mt-0.5 font-medium">{content.subject}</p>
                  </div>
                  <div className="border-t pt-3">
                    <p className="text-muted-foreground text-xs">Message Preview</p>
                    <p className="text-foreground/90 mt-1 leading-relaxed whitespace-pre-wrap">
                      {content.preview}
                    </p>
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button type="button" variant="outline" onClick={() => setMailModalTarget(null)}>
                    Close
                  </Button>
                </div>
              </div>
            );
          })()}
      </Dialog>
    </div>
  );
}
