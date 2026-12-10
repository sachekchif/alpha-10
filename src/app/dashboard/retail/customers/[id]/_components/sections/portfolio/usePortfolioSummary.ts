'use client';

import {
  useGetMutualFundHoldingsQuery,
  useGetPortfolioGroupsQuery,
  useGetUserBondsQuery,
  useGetUserFixedReturnsQuery,
  useGetUserStocksQuery,
  type PortfolioGroupsPayload,
} from '@/auth/services/retailApi';
import { formatNaira } from '@/lib/labels';
import type { HoldingTab } from './GroupCards';
import { openFixedReturns, splitSymplusHoldings, sumBy, type FixedReturnRow, type FundHolding } from './portfolioData';

export type ProductSummary = { value: string; note: string; loading: boolean };

const plural = (n: number, word: string) => `${n} ${n === 1 ? word : `${word}s`}`;
const UNAVAILABLE = { value: 'Not available', note: 'Could not load' };

/**
 * Card figures for all four products, loaded with the page. The groups endpoint
 * only reports some products, so the rest come from each product's own list.
 */
export function usePortfolioSummary(userId: string) {
  const skip = { skip: !userId };
  const groupsQ = useGetPortfolioGroupsQuery(userId, skip);
  const fundsQ = useGetMutualFundHoldingsQuery(userId, skip);
  const fixedQ = useGetUserFixedReturnsQuery(userId, skip);
  const bondsQ = useGetUserBondsQuery(userId, skip);
  const stocksQ = useGetUserStocksQuery(userId, skip);

  const payload = groupsQ.data?.data as unknown as PortfolioGroupsPayload | undefined;
  const group = (code: HoldingTab) => payload?.groups?.find((g) => g.code === code);
  const fromGroup = (code: HoldingTab) => {
    const g = group(code);
    return g && { value: formatNaira(g.currentValue), note: plural(g.investmentCount ?? 0, 'investment'), loading: false };
  };

  const funds = splitSymplusHoldings<FundHolding>(fundsQ.data?.data);
  const bonds = splitSymplusHoldings(bondsQ.data?.data);
  const fixed = openFixedReturns((Array.isArray(fixedQ.data?.data) ? fixedQ.data?.data : []) as unknown as FixedReturnRow[]);
  const account = (stocksQ.data?.data as { stockAccount?: unknown } | undefined)?.stockAccount;

  const products: Record<HoldingTab, ProductSummary> = {
    mutual_funds: fromGroup('mutual_funds') ?? {
      ...(fundsQ.isError || funds.error
        ? UNAVAILABLE
        : { value: formatNaira(sumBy(funds.rows, (f) => f.current_value)), note: plural(funds.rows.length, 'investment') }),
      loading: fundsQ.isLoading,
    },
    fixed_returns: fromGroup('fixed_returns') ?? {
      ...(fixedQ.isError
        ? UNAVAILABLE
        : {
            value: formatNaira(fixed.total),
            note: plural(fixed.count, 'open placement') + (fixed.foreign ? `, ${fixed.foreign} in other currencies` : ''),
          }),
      loading: fixedQ.isLoading,
    },
    bonds: fromGroup('bonds') ?? {
      ...(bondsQ.isError || bonds.error
        ? UNAVAILABLE
        : bonds.rows.length === 0
          ? { value: formatNaira(0), note: 'No bonds held' }
          : { value: plural(bonds.rows.length, 'bond'), note: 'Open the tab for values' }),
      loading: bondsQ.isLoading,
    },
    stocks: fromGroup('stocks') ?? {
      ...(stocksQ.isError
        ? UNAVAILABLE
        : { value: account ? 'Account open' : 'No account', note: account ? 'Values are not provided' : 'Not opened yet' }),
      loading: stocksQ.isLoading,
    },
  };

  // The groups total leaves out any product it does not list, so add open fixed returns when that happens.
  const missingFixed = group('fixed_returns') || fixedQ.isError ? 0 : fixed.total;

  return {
    payload,
    products,
    invested: payload?.total === undefined ? undefined : payload.total + missingFixed,
    loading: groupsQ.isLoading || fixedQ.isLoading,
    isError: groupsQ.isError,
    error: groupsQ.error,
    refetch: () => {
      void groupsQ.refetch();
      void fixedQ.refetch();
    },
  };
}
