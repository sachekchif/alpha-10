'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Select } from 'antd';
import { ArrowLeft, Lock, RefreshCw, Send } from 'lucide-react';

import { RoleGuard } from '@/auth/components/RoleGuard';
import { useToast } from '@/auth/components/ToastContainer';
import {
  useAddSupportNoteMutation,
  useAssignSupportCaseMutation,
  useGetAdminUsersQuery,
  useGetSupportCaseByIdQuery,
  useGetSupportMacrosQuery,
  useSendSupportMacroMutation,
  useUpdateSupportCaseStatusMutation,
  type AdminUser,
  type SupportCaseStatus,
  type SupportMacro,
} from '@/auth/services/adminApi';
import { useGetRetailUserByIdQuery } from '@/auth/services/retailApi';
import { ErrorState } from '@/components/ui/ErrorState';
import { Pill } from '@/components/ui/Record';
import { errorMessage } from '@/lib/apiError';
import { formatDateTime, formatNaira, humanizeEnum, transactionStatusLabel, transactionTypeLabel } from '@/lib/labels';
import { listFrom } from '@/lib/listFrom';
import { isStaffMessage, waitingLabel } from '@/lib/support';

export default function SupportCasePage() {
  return (
    <RoleGuard allowedRoles={['All']}>
      <SupportCaseContent />
    </RoleGuard>
  );
}

const card = 'rounded-2xl border border-gray-200/80 bg-white dark:border-gray-800 dark:bg-gray-900';
const STATUSES: SupportCaseStatus[] = ['Open', 'WaitingOnUs', 'WaitingOnYou', 'Resolved'];

function adminName(admin?: AdminUser) {
  return admin ? `${admin.firstName ?? ''} ${admin.lastName ?? ''}`.trim() || admin.email : '';
}

function SupportCaseContent() {
  const { id } = useParams<{ id: string }>();
  const toast = useToast();
  const caseQ = useGetSupportCaseByIdQuery(id);
  const detail = caseQ.data?.data;
  const ticket = detail?.case;
  const userQ = useGetRetailUserByIdQuery(ticket?.userId ?? '', { skip: !ticket?.userId });
  const profile = userQ.data?.data?.profile;
  const adminsQ = useGetAdminUsersQuery({ pageNumber: 1, pageSize: 100 });
  const admins = listFrom<AdminUser>((adminsQ.data?.data as { users?: unknown } | undefined)?.users ?? adminsQ.data?.data);
  const macrosQ = useGetSupportMacrosQuery();
  const macros = listFrom<SupportMacro>(macrosQ.data?.data);

  const [addNote, noteState] = useAddSupportNoteMutation();
  const [assignCase, assignState] = useAssignSupportCaseMutation();
  const [updateStatus, statusState] = useUpdateSupportCaseStatusMutation();
  const [sendMacro, macroState] = useSendSupportMacroMutation();

  const [text, setText] = useState('');
  const [internal, setInternal] = useState(false);
  const [macroCode, setMacroCode] = useState('');

  // Open on the latest message, and follow new ones.
  const thread = useRef<HTMLOListElement>(null);
  const messageCount = ticket?.messages?.length ?? 0;
  useEffect(() => {
    if (thread.current) thread.current.scrollTop = thread.current.scrollHeight;
  }, [messageCount]);

  const run = async (task: () => Promise<unknown>, done: string, failed: string) => {
    try {
      await task();
      toast.success(done, 'Done');
      void caseQ.refetch();
      return true;
    } catch (error: unknown) {
      toast.error(errorMessage(error) || failed, 'Error');
      return false;
    }
  };

  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    const body = text.trim();
    if (!body) return;
    const sent = await run(
      () => addNote({ id, body: { body, isInternal: internal } }).unwrap(),
      internal ? 'Internal note saved.' : 'Reply sent to the customer.',
      'Your message was not sent.'
    );
    if (sent) setText('');
  };

  const back = (
    <Link href="/dashboard/support" className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-gray-900 dark:hover:text-white">
      <ArrowLeft size={15} /> All tickets
    </Link>
  );

  if (caseQ.isError || (!caseQ.isLoading && !ticket)) {
    return (
      <div className="space-y-4">
        {back}
        <ErrorState title="Could not load this ticket" message={errorMessage(caseQ.error)} onRetry={() => void caseQ.refetch()} />
      </div>
    );
  }
  if (!ticket) {
    return (
      <div className="space-y-4">
        {back}
        <p className="py-20 text-center text-sm text-gray-500">Loading ticket…</p>
      </div>
    );
  }

  const messages = [...(ticket.messages ?? [])].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const profileName = profile ? `${profile.firstName ?? ''} ${profile.lastName ?? ''}`.trim() : '';
  const lastFromCustomer = [...messages].reverse().find((m) => !m.isInternal && !isStaffMessage(m.authorType));
  // Some tickets point at a user the customer list does not know, so fall back to how they signed their messages.
  const customerName = profileName || lastFromCustomer?.authorName || '';
  const assignee = ticket.assignedAdminName || adminName(admins.find((a) => a.id === ticket.assignedAdminUserId));
  const resolved = ticket.status === 'Resolved';
  const transactions = (detail?.recentTransactions ?? []).slice(0, 5);
  const chosenMacro = macros.find((m) => m.code === macroCode);
  const reference = ticket.ticketNumber || ticket.caseNumber;

  return (
    <div className="w-full space-y-5 pb-12">
      {back}

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="break-words text-[28px] font-bold tracking-[-0.03em] text-gray-950 dark:text-white">{ticket.subject || 'No subject'}</h1>
          <p className="mt-1 text-sm text-gray-500">
            {[reference, humanizeEnum(ticket.categoryName || ticket.category || ticket.categoryCode), `Opened ${formatDateTime(ticket.createdAt)}`]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn-quiet" onClick={() => void caseQ.refetch()}>
            <RefreshCw size={13} className={caseQ.isFetching ? 'animate-spin' : ''} /> Refresh
          </button>
          {!resolved && (
            <button
              type="button"
              className="btn-ink"
              disabled={statusState.isLoading}
              onClick={() => void run(() => updateStatus({ id, body: { status: 'Resolved' } }).unwrap(), 'Ticket resolved.', 'Could not resolve the ticket.')}
            >
              Mark resolved
            </button>
          )}
        </div>
      </header>

      <div className={`${card} flex flex-wrap items-center gap-x-8 gap-y-2 px-5 py-4 text-sm`}>
        <span className="font-semibold">
          <Pill tone={resolved ? 'good' : ticket.status === 'WaitingOnUs' ? 'bad' : 'warn'}>{waitingLabel(ticket.status)}</Pill>
        </span>
        <span className="text-gray-600 dark:text-gray-300">
          {assignee ? <>Assigned to <strong>{assignee}</strong></> : <strong>Nobody is assigned yet</strong>}
        </span>
        {lastFromCustomer && <span className="text-gray-600 dark:text-gray-300">Customer last wrote {formatDateTime(lastFromCustomer.createdAt)}</span>}
        {ticket.slaDueAt && !resolved && (
          <span className={ticket.isOverdue ? 'font-semibold text-red-700' : 'text-gray-600 dark:text-gray-300'}>
            {ticket.isOverdue ? 'Overdue since' : 'Reply due'} {formatDateTime(ticket.slaDueAt)}
          </span>
        )}
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section aria-label="Conversation" className={`${card} flex flex-col overflow-hidden`}>
          <ol ref={thread} className="flex max-h-[520px] flex-col gap-4 overflow-y-auto p-5">
            {messages.length === 0 && <li className="py-10 text-center text-sm text-gray-500">No messages on this ticket yet.</li>}
            {messages.map((m) => {
              const staff = isStaffMessage(m.authorType);
              return (
                <li key={m.id} className={`max-w-[80%] ${staff ? 'self-end' : 'self-start'}`}>
                  <p className={`mb-1 text-xs text-gray-500 ${staff ? 'text-right' : ''}`}>
                    {m.authorName || (staff ? 'Staff' : customerName || 'Customer')} · {formatDateTime(m.createdAt)}
                  </p>
                  <div
                    className={`whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-sm ${
                      m.isInternal
                        ? 'border border-dashed border-amber-400 bg-amber-50 text-amber-950'
                        : staff
                          ? 'bg-[#961A1C] text-white'
                          : 'bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-100'
                    }`}
                  >
                    {m.isInternal && (
                      <span className="mb-1 flex items-center gap-1 text-xs font-semibold">
                        <Lock size={11} /> Internal note. The customer cannot see this.
                      </span>
                    )}
                    {m.body}
                  </div>
                </li>
              );
            })}
          </ol>

          <form onSubmit={send} className="border-t border-gray-200/80 p-4 dark:border-gray-800">
            <div role="radiogroup" aria-label="Message type" className="mb-3 flex gap-2">
              {[
                { label: 'Reply to customer', value: false },
                { label: 'Internal note', value: true },
              ].map((option) => (
                <button
                  key={option.label}
                  type="button"
                  role="radio"
                  aria-checked={internal === option.value}
                  onClick={() => setInternal(option.value)}
                  className={internal === option.value ? 'btn-ink btn-ink--sm' : 'btn-quiet btn-ink--sm'}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <textarea
              aria-label={internal ? 'Internal note' : 'Reply to customer'}
              rows={4}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={internal ? 'Write a note for your team…' : `Write to ${customerName || 'the customer'}…`}
              className={`w-full resize-y rounded-xl border p-3 text-sm text-gray-900 focus:border-[#961A1C] focus:outline-none dark:bg-gray-800 dark:text-gray-100 ${
                internal ? 'border-amber-400 bg-amber-50' : 'border-gray-200 dark:border-gray-700'
              }`}
            />
            <div className="mt-3 flex justify-end">
              <button type="submit" className="btn-ink" disabled={!text.trim() || noteState.isLoading}>
                <Send size={13} /> {noteState.isLoading ? 'Sending…' : internal ? 'Save note' : 'Send to customer'}
              </button>
            </div>

            {macros.length > 0 && (
              <div className="mt-4 border-t border-gray-100 pt-4 dark:border-gray-800">
                <div className="flex gap-2">
                  <Select
                    aria-label="Saved reply"
                    value={macroCode || undefined}
                    onChange={setMacroCode}
                    placeholder="Or send a saved reply…"
                    className="min-w-0 flex-1"
                    options={macros.map((m) => ({ value: m.code, label: m.title }))}
                  />
                  <button
                    type="button"
                    className="btn-quiet"
                    disabled={!chosenMacro || macroState.isLoading}
                    onClick={async () => {
                      if (await run(() => sendMacro({ id, code: macroCode }).unwrap(), 'Saved reply sent.', 'The saved reply was not sent.')) setMacroCode('');
                    }}
                  >
                    Send saved reply
                  </button>
                </div>
                {chosenMacro && <p className="mt-2 whitespace-pre-wrap rounded-xl bg-gray-50 p-3 text-sm text-gray-600 dark:bg-gray-800 dark:text-gray-300">{chosenMacro.body}</p>}
              </div>
            )}
          </form>
        </section>

        <aside className="space-y-5">
          <section className={`${card} space-y-4 p-5`}>
            <h2 className="text-sm font-bold text-gray-950 dark:text-white">Ticket</h2>
            <label className="block text-xs text-gray-500">
              Who is it waiting on?
              <Select
                value={ticket.status}
                disabled={statusState.isLoading}
                className="mt-1 w-full"
                onChange={(status: SupportCaseStatus) =>
                  void run(() => updateStatus({ id, body: { status } }).unwrap(), `Now: ${waitingLabel(status)}.`, 'Could not change the status.')
                }
                options={STATUSES.map((status) => ({ value: status, label: waitingLabel(status) }))}
              />
            </label>
            <label className="block text-xs text-gray-500">
              Assigned to
              <Select
                value={ticket.assignedAdminUserId || undefined}
                placeholder="Nobody"
                disabled={assignState.isLoading || adminsQ.isError}
                loading={adminsQ.isLoading}
                className="mt-1 w-full"
                onChange={(adminUserId: string) =>
                  void run(() => assignCase({ id, body: { adminUserId } }).unwrap(), 'Ticket assigned.', 'Could not assign the ticket.')
                }
                options={admins.filter((a) => a.isActive !== false).map((a) => ({ value: a.id, label: adminName(a) }))}
              />
            </label>
            {adminsQ.isError && <p role="alert" className="text-xs text-red-700">The staff list could not be loaded.</p>}
            <button
              type="button"
              className="btn-quiet w-full justify-center"
              disabled={assignState.isLoading}
              onClick={() => void run(() => assignCase({ id, body: { adminUserId: null } }).unwrap(), 'Ticket assigned to you.', 'Could not assign the ticket.')}
            >
              Assign to me
            </button>
            {ticket.priority && <p className="text-xs text-gray-500">Priority: <strong className="text-gray-900 dark:text-white">{ticket.priority}</strong></p>}
          </section>

          <section className={`${card} space-y-2 p-5 text-sm`}>
            <h2 className="text-sm font-bold text-gray-950 dark:text-white">Customer</h2>
            {userQ.isLoading ? (
              <p className="text-gray-500">Loading…</p>
            ) : profile ? (
              <>
                <p className="font-semibold text-gray-900 dark:text-white">{customerName || 'Unnamed customer'}</p>
                <p className="break-words text-gray-600 dark:text-gray-300">{profile.email || 'No email'}</p>
                <p className="text-gray-600 dark:text-gray-300">{profile.phoneNumber || 'No phone number'}</p>
                <Link href={`/dashboard/retail/customers/${ticket.userId}`} className="inline-block font-semibold text-[#961A1C] hover:underline">
                  Open customer profile
                </Link>
              </>
            ) : (
              <>
                {customerName && <p className="font-semibold text-gray-900 dark:text-white">{customerName}</p>}
                {detail?.case.customerId && <p className="text-gray-600 dark:text-gray-300">Customer ID {detail.case.customerId}</p>}
                <p className="text-gray-500">No customer account was found for this ticket.</p>
              </>
            )}
            {detail?.wallet && (
              <div className="border-t border-gray-100 pt-3 dark:border-gray-800">
                <p className="text-xs text-gray-500">Wallet balance</p>
                <p className="break-words font-semibold tabular-nums text-gray-900 dark:text-white">{formatNaira(detail.wallet.balance)}</p>
                <p className="font-mono text-xs text-gray-500">{detail.wallet.walletNumber}</p>
              </div>
            )}
          </section>

          {transactions.length > 0 && (
            <section className={`${card} p-5`}>
              <h2 className="text-sm font-bold text-gray-950 dark:text-white">Recent transactions</h2>
              <ul className="mt-2 divide-y divide-gray-100 dark:divide-gray-800">
                {transactions.map((t) => (
                  <li key={t.id} className="flex items-start justify-between gap-3 py-2.5 text-sm">
                    <span className="min-w-0">
                      <span className="block truncate text-gray-900 dark:text-gray-100">{transactionTypeLabel(t.transactionType).label}</span>
                      <span className="block text-xs text-gray-500">{formatDateTime(t.transactionDate)}</span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block font-semibold tabular-nums">{formatNaira(t.amount)}</span>
                      <span className="block text-xs text-gray-500">{transactionStatusLabel(t.status).label}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
