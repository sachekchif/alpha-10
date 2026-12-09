'use client';

import React, { useState } from 'react';
import { Drawer } from 'antd';
import { Download } from 'lucide-react';

import {
  useLazyGetMutualFundAccruedInterestQuery,
  useLazyGetMutualFundPenaltyQuery,
  useLazyGetMutualFundStatementQuery,
  useLazyGetMutualFundTransactionsQuery,
} from '@/auth/services/retailApi';
import { ErrorState } from '@/components/ui/ErrorState';
import { Field, FieldGrid } from '@/components/ui/FieldGrid';
import { SectionCard } from '@/components/ui/SectionCard';
import { formatDate, formatNaira } from '@/lib/labels';
import { errorMessage } from '../../useCustomer';
import { gainLossPercent, isYes, type FundHolding } from './portfolioData';
import { RecordsTable } from './RecordsTable';

function isoDaysAgo(days: number) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

type Result = { kind: 'ok'; node: React.ReactNode } | { kind: 'error'; message?: string } | null;

function asRows(data: unknown): Record<string, unknown>[] {
  const root = (data as { data?: unknown } | undefined)?.data ?? data;
  if (Array.isArray(root)) return root as Record<string, unknown>[];
  const list = (root as { transactions?: unknown; items?: unknown } | undefined);
  const inner = list?.transactions ?? list?.items;
  return Array.isArray(inner) ? (inner as Record<string, unknown>[]) : [];
}

export function FundDrawer({
  userId,
  fund,
  onClose,
}: {
  userId: string;
  fund: FundHolding | null;
  onClose: () => void;
}) {
  const [from, setFrom] = useState(isoDaysAgo(90));
  const [to, setTo] = useState(isoDaysAgo(0));
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [result, setResult] = useState<Result>(null);

  const [getTx] = useLazyGetMutualFundTransactionsQuery();
  const [getStatement] = useLazyGetMutualFundStatementQuery();
  const [getPenalty] = useLazyGetMutualFundPenaltyQuery();
  const [getInterest] = useLazyGetMutualFundAccruedInterestQuery();

  const fundAccountId = fund?.fund_account_id ?? '';
  const isMoneyMarket = isYes(fund?.is_money_market_fund_yesno);
  const pct = gainLossPercent(fund?.cost_value, fund?.gain_loss_amount);

  const run = async (key: string, task: () => Promise<React.ReactNode>) => {
    setBusy(key);
    setResult(null);
    try {
      setResult({ kind: 'ok', node: await task() });
    } catch (e) {
      setResult({ kind: 'error', message: errorMessage(e) });
    } finally {
      setBusy(null);
    }
  };

  const args = { id: userId, fundAccountId, startDate: from, endDate: to };

  const transactions = () =>
    run('tx', async () => {
      const res = await getTx(args).unwrap();
      const rows = asRows(res);
      return rows.length === 0 ? (
        <p className="text-sm text-gray-500">No transactions between {formatDate(from)} and {formatDate(to)}.</p>
      ) : (
        <RecordsTable rows={rows} />
      );
    });

  const statement = () =>
    run('statement', async () => {
      const res = await getStatement(args).unwrap();
      const b64 = (res as { data?: { statementBase64?: string } })?.data?.statementBase64;
      if (!b64) return <p className="text-sm text-gray-500">No statement was returned for this period.</p>;
      return (
        <a
          href={`data:application/pdf;base64,${b64}`}
          download={`statement-${fundAccountId}-${from}-to-${to}.pdf`}
          className="inline-flex items-center gap-1.5 rounded-md bg-gray-950 px-3 py-1.5 text-sm font-medium text-white hover:bg-gray-800"
        >
          <Download size={14} /> Download statement (PDF)
        </a>
      );
    });

  const interest = () =>
    run('interest', async () => {
      const res = await getInterest({ id: userId, fundAccountId }).unwrap();
      const data = (res as { data?: unknown }).data;
      return data && typeof data === 'object' ? (
        <FieldGrid>
          {Object.entries(data as Record<string, unknown>).map(([k, v]) => (
            <Field key={k} label={k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase())} value={typeof v === 'number' ? formatNaira(v) : String(v ?? '')} />
          ))}
        </FieldGrid>
      ) : (
        <p className="text-sm text-gray-500">No accrued interest was returned.</p>
      );
    });

  const penalty = () =>
    run('penalty', async () => {
      const value = Number(amount);
      if (!Number.isFinite(value) || value <= 0) throw { data: { statusMessage: 'Enter an amount greater than zero.' } };
      const res = await getPenalty({ id: userId, fundAccountId, amount: value }).unwrap();
      const data = (res as { data?: unknown }).data;
      const charge = typeof data === 'number' ? data : (data as { penaltyAmount?: number } | undefined)?.penaltyAmount;
      return charge === undefined ? (
        <p className="text-sm text-gray-500">No redemption charge applies to {formatNaira(value)}.</p>
      ) : (
        <p className="text-sm text-gray-900 dark:text-gray-100">
          Redeeming {formatNaira(value)} would cost <strong>{formatNaira(charge)}</strong> in charges.
        </p>
      );
    });

  const btn =
    'cursor-pointer rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200';

  return (
    <Drawer
      open={!!fund}
      onClose={() => {
        setResult(null);
        onClose();
      }}
      size={640}
      title={fund?.fund_description || fund?.account_description || 'Fund account'}
      destroyOnHidden
    >
      {fund && (
        <div className="space-y-5">
          <SectionCard title="Position">
            <FieldGrid>
              <Field label="Account" value={fund.account_description} />
              <Field label="Fund account ID" value={fund.fund_account_id} mono />
              <Field label="Units held" value={fund.balance_quantity?.toLocaleString('en-NG')} />
              <Field label="Current price" value={formatNaira(fund.current_bid_price)} />
              <Field label="Current value" value={formatNaira(fund.current_value)} />
              <Field label="Cost" value={formatNaira(fund.cost_value)} />
              <Field
                label="Gain or loss"
                value={`${formatNaira(fund.gain_loss_amount)}${pct === undefined ? '' : ` (${pct.toFixed(2)}%)`}`}
              />
              <Field label="Accrued interest outstanding" value={formatNaira(fund.outstanding_accrued_interest)} />
              <Field label="Opened" value={formatDate(fund.account_opened_date)} />
              <Field label="Valued on" value={formatDate(fund.balance_date)} />
            </FieldGrid>
          </SectionCard>

          <SectionCard title="Look up" description="These ask Symplus live, so they can be slow or fail.">
            <div className="mb-3 grid grid-cols-2 gap-3">
              <label className="text-xs text-gray-500">
                From
                <input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} className="mt-1 block w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100" />
              </label>
              <label className="text-xs text-gray-500">
                To
                <input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} className="mt-1 block w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100" />
              </label>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={btn} disabled={!!busy} onClick={transactions}>
                {busy === 'tx' ? 'Loading…' : 'Transactions'}
              </button>
              <button type="button" className={btn} disabled={!!busy} onClick={statement}>
                {busy === 'statement' ? 'Preparing…' : 'Statement'}
              </button>
              {isMoneyMarket && (
                <button type="button" className={btn} disabled={!!busy} onClick={interest}>
                  {busy === 'interest' ? 'Loading…' : 'Accrued interest'}
                </button>
              )}
            </div>
            <div className="mt-4 flex items-end gap-2 border-t border-gray-100 pt-4 dark:border-gray-800">
              <label className="flex-1 text-xs text-gray-500">
                Redemption charge for an amount (₦)
                <input
                  type="number"
                  min="0"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="e.g. 50000"
                  className="mt-1 block w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                />
              </label>
              <button type="button" className={btn} disabled={!!busy} onClick={penalty}>
                {busy === 'penalty' ? 'Checking…' : 'Check charge'}
              </button>
            </div>

            {result && (
              <div className="mt-4 border-t border-gray-100 pt-4 dark:border-gray-800">
                {result.kind === 'ok' ? (
                  result.node
                ) : (
                  <ErrorState compact title="Symplus could not answer that" message={result.message} />
                )}
              </div>
            )}
          </SectionCard>
        </div>
      )}
    </Drawer>
  );
}
