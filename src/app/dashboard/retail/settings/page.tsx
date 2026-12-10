'use client';

import { Hero } from '@/components/ui/Hero';
import { useState } from 'react';
import { ArrowDownToLine, CheckCircle2, Landmark, Loader2, RefreshCw } from 'lucide-react';
import { RoleGuard } from '@/auth/components/RoleGuard';
import { useToast } from '@/auth/components/ToastContainer';
import BackendCapabilityNotice from '@/components/BackendCapabilityNotice';
import {
  useGetRetailGLsQuery,
  useUpdateRetailGLsMutation,
  useGetFundingAccountGLsQuery,
  useUpdateFundingAccountGLMutation,
  useUpdateMinimumInvestmentMutation,
  type BulkUpdateCashInflowGlsRequest,
  type CashInflowGlMapping,
  type CashInflowProductGroup,
  type FundingAccountGl,
  type UpsertCashInflowGlRequest,
  type UpsertFundingAccountGlRequest,
} from '@/auth/services/adminApi';

const PRODUCT_GROUPS: CashInflowProductGroup[] = [
  'mutual_funds',
  'fixed_returns',
  'bonds',
  'stocks',
];
const INPUT_CLASS =
  'mt-1 w-full rounded-[10px] border border-gray-200 bg-white p-2.5 text-sm text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-white';

export default function RetailSettingsPage() {
  return (
    <RoleGuard allowedRoles={['SuperAdmin', 'Control']}>
      <RetailSettingsContent />
    </RoleGuard>
  );
}

function RetailSettingsContent() {
  const toast = useToast();
  const retailGLs = useGetRetailGLsQuery();
  const [updateRetailGLs, retailGLUpdate] = useUpdateRetailGLsMutation();
  const fundingGLs = useGetFundingAccountGLsQuery();
  const [updateFundingGL, fundingGLUpdate] = useUpdateFundingAccountGLMutation();
  const [updateMinimumInvestment, minimumInvestmentUpdate] = useUpdateMinimumInvestmentMutation();
  const [retailEdits, setRetailEdits] = useState<Record<string, Partial<UpsertCashInflowGlRequest>>>({});
  const [fundingEdits, setFundingEdits] = useState<Record<string, Partial<UpsertFundingAccountGlRequest>>>({});
  const [minimumInvestmentAmount, setMinimumInvestmentAmount] = useState('');
  const retailMappings = (Array.isArray(retailGLs.data?.data) ? retailGLs.data.data : [])
    .map((mapping) => ({ ...mapping, ...retailEdits[mapping.id] }));
  const fundingMappings = (Array.isArray(fundingGLs.data?.data) ? fundingGLs.data.data : [])
    .map((mapping) => ({ ...mapping, ...fundingEdits[mapping.id] }));

  function updateRetailMapping<K extends keyof UpsertCashInflowGlRequest>(
    id: string,
    field: K,
    value: UpsertCashInflowGlRequest[K],
  ) {
    setRetailEdits((edits) => ({
      ...edits,
      [id]: { ...edits[id], [field]: value },
    }));
  }

  function updateFundingMapping<K extends keyof UpsertFundingAccountGlRequest>(
    id: string,
    field: K,
    value: UpsertFundingAccountGlRequest[K],
  ) {
    setFundingEdits((edits) => ({
      ...edits,
      [id]: { ...edits[id], [field]: value },
    }));
  }

  async function saveRetailMappings(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body: BulkUpdateCashInflowGlsRequest = {
      items: retailMappings.map((mapping) => ({
        productGroup: mapping.productGroup,
        productId: mapping.productId,
        productDescription: mapping.productDescription,
        accountId: mapping.accountId,
        planId: mapping.planId,
        accountDescription: mapping.accountDescription,
        currency: mapping.currency,
        isActive: mapping.isActive,
        allowInvestment: mapping.allowInvestment,
      })),
    };

    try {
      await updateRetailGLs(body).unwrap();
      toast.success('Cash-inflow GL mappings saved.', 'Settings Saved');
      setRetailEdits({});
      retailGLs.refetch();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, 'Failed to save cash-inflow GL mappings.'), 'Update Failed');
    }
  }

  async function saveFundingMapping(mapping: FundingAccountGl) {
    try {
      await updateFundingGL({
        code: mapping.code,
        accountId: mapping.accountId,
        description: mapping.description,
        isActive: mapping.isActive,
      }).unwrap();
      toast.success(`Funding GL "${mapping.code}" updated.`, 'Funding GL Updated');
      setFundingEdits((edits) => {
        const remainingEdits = { ...edits };
        delete remainingEdits[mapping.id];
        return remainingEdits;
      });
      fundingGLs.refetch();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, 'Failed to update funding GL.'), 'Update Failed');
    }
  }

  async function saveMinimumInvestment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amount = Number(minimumInvestmentAmount);
    if (!Number.isFinite(amount) || amount < 0) {
      toast.error('Enter a non-negative minimum investment amount.', 'Invalid Amount');
      return;
    }

    try {
      await updateMinimumInvestment({ minimumInvestmentAmount: amount }).unwrap();
      toast.success('Minimum investment amount updated.', 'Settings Saved');
      setMinimumInvestmentAmount('');
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, 'Failed to update the minimum investment amount.'), 'Update Failed');
    }
  }

  return (
    <div className="flex w-full flex-col gap-6 pb-16">
      <Hero
        title="Retail Controls"
        subtitle="Where customer money is booked, and the smallest amount a customer can invest."
        loading={retailGLs.isLoading || fundingGLs.isLoading}
        error={retailGLs.isError || fundingGLs.isError}
        stats={[
          { label: 'Cash-inflow mappings', value: String(retailMappings.length), hint: 'One per product', icon: <ArrowDownToLine size={18} /> },
          { label: 'Funding accounts', value: String(fundingMappings.length), hint: 'Accounts money is sent from', icon: <Landmark size={18} /> },
          { label: 'Active funding accounts', value: String(fundingMappings.filter((mapping) => mapping.isActive).length), hint: 'In use now', icon: <CheckCircle2 size={18} /> },
        ]}
      />

      <section className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white dark:border-gray-800 dark:bg-gray-900">
        <div className="flex items-center justify-between bg-[#fbecec] px-5 py-3.5 dark:bg-gray-800">
          <div>
            <h2 className="text-[15px] font-bold text-gray-950 dark:text-white">Cash-inflow GL mappings</h2>
            <p className="mt-1 text-xs text-gray-500">Values are loaded from the API; only returned records are editable.</p>
          </div>
          <button type="button" onClick={() => { setRetailEdits({}); void retailGLs.refetch(); }} aria-label="Refresh cash-inflow GL mappings">
            <RefreshCw size={15} className={retailGLs.isFetching ? 'animate-spin' : ''} />
          </button>
        </div>
        {retailGLs.isError ? (
          <p role="alert" className="p-5 text-sm text-red-700 dark:text-red-300">
            Cash-inflow GL mappings could not be loaded.
          </p>
        ) : retailGLs.isLoading ? (
          <LoadingState label="Loading cash-inflow GL mappings..." />
        ) : retailMappings.length === 0 ? (
          <p className="p-5 text-sm text-gray-500">The API returned no cash-inflow GL mappings.</p>
        ) : (
          <form onSubmit={saveRetailMappings} className="space-y-4 p-5">
            {retailMappings.map((mapping) => (
              <fieldset key={mapping.id} className="grid grid-cols-1 gap-4 rounded-lg border border-gray-200 p-4 dark:border-gray-700 md:grid-cols-2 lg:grid-cols-3">
                <legend className="px-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                  {mapping.productDescription || mapping.productId}
                </legend>
                <label className="text-xs text-gray-600 dark:text-gray-400">
                  Product group
                  <select
                    required
                    value={mapping.productGroup}
                    onChange={(event) => updateRetailMapping(mapping.id, 'productGroup', event.target.value as CashInflowProductGroup)}
                    className={INPUT_CLASS}
                  >
                    {PRODUCT_GROUPS.map((group) => <option key={group} value={group}>{group}</option>)}
                  </select>
                </label>
                {([
                  ['productId', 'Product ID'],
                  ['productDescription', 'Product description'],
                  ['accountId', 'Account ID'],
                  ['planId', 'Plan ID'],
                  ['accountDescription', 'Account description'],
                  ['currency', 'Currency'],
                ] as const).map(([field, label]) => (
                  <label key={field} className="text-xs text-gray-600 dark:text-gray-400">
                    {label}
                    <input
                      required
                      value={mapping[field]}
                      onChange={(event) => updateRetailMapping(mapping.id, field, event.target.value)}
                      className={INPUT_CLASS}
                    />
                  </label>
                ))}
                <BooleanField
                  label="Active"
                  checked={mapping.isActive}
                  onChange={(value) => updateRetailMapping(mapping.id, 'isActive', value)}
                />
                <BooleanField
                  label="Allow investment"
                  checked={mapping.allowInvestment}
                  onChange={(value) => updateRetailMapping(mapping.id, 'allowInvestment', value)}
                />
              </fieldset>
            ))}
            <div className="flex justify-end border-t border-gray-100 pt-4 dark:border-gray-700">
              <button
                type="submit"
                disabled={retailGLUpdate.isLoading || retailGLs.isLoading}
                className="btn-ink"
              >
                {retailGLUpdate.isLoading ? 'Saving...' : 'Save cash-inflow mappings'}
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white dark:border-gray-800 dark:bg-gray-900">
        <div className="flex items-center justify-between bg-[#fbecec] px-5 py-3.5 dark:bg-gray-800">
          <div>
            <h2 className="text-[15px] font-bold text-gray-950 dark:text-white">Funding account GLs</h2>
            <p className="mt-1 text-xs text-gray-500">Each returned funding GL can be saved individually.</p>
          </div>
          <button type="button" onClick={() => { setFundingEdits({}); void fundingGLs.refetch(); }} aria-label="Refresh funding account GLs">
            <RefreshCw size={15} className={fundingGLs.isFetching ? 'animate-spin' : ''} />
          </button>
        </div>
        {fundingGLs.isError ? (
          <p role="alert" className="p-5 text-sm text-red-700 dark:text-red-300">
            Funding-account GLs could not be loaded.
          </p>
        ) : fundingGLs.isLoading ? (
          <LoadingState label="Loading funding-account GLs..." />
        ) : fundingMappings.length === 0 ? (
          <p className="p-5 text-sm text-gray-500">The API returned no funding-account GLs.</p>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-gray-700">
            {fundingMappings.map((mapping) => (
              <form
                key={mapping.id}
                onSubmit={(event) => {
                  event.preventDefault();
                  void saveFundingMapping(mapping);
                }}
                className="grid grid-cols-1 items-end gap-4 p-5 md:grid-cols-2 lg:grid-cols-4"
              >
                <label className="text-xs text-gray-600 dark:text-gray-400">
                  Code
                  <input required value={mapping.code} onChange={(event) => updateFundingMapping(mapping.id, 'code', event.target.value)} className={INPUT_CLASS} />
                </label>
                <label className="text-xs text-gray-600 dark:text-gray-400">
                  Account ID
                  <input required value={mapping.accountId} onChange={(event) => updateFundingMapping(mapping.id, 'accountId', event.target.value)} className={INPUT_CLASS} />
                </label>
                <label className="text-xs text-gray-600 dark:text-gray-400">
                  Description
                  <input required value={mapping.description} onChange={(event) => updateFundingMapping(mapping.id, 'description', event.target.value)} className={INPUT_CLASS} />
                </label>
                <div className="flex items-center justify-between gap-3">
                  <BooleanField
                    label="Active"
                    checked={mapping.isActive}
                    onChange={(value) => updateFundingMapping(mapping.id, 'isActive', value)}
                  />
                  <button
                    type="submit"
                    disabled={fundingGLUpdate.isLoading}
                    className="btn-ink"
                  >
                    {fundingGLUpdate.isLoading ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </form>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-gray-200/80 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <h2 className="text-[15px] font-bold text-gray-950 dark:text-white">Minimum investment amount</h2>
        <p className="mt-1 text-xs text-gray-500">
          Set the smallest amount a customer can invest in a single transaction.
        </p>
        <form onSubmit={saveMinimumInvestment} className="mt-4 flex flex-wrap items-end gap-3">
          <label className="text-xs text-gray-600 dark:text-gray-400">
            New minimum amount
            <input
              type="number"
              min="0"
              step="0.01"
              required
              value={minimumInvestmentAmount}
              onChange={(event) => setMinimumInvestmentAmount(event.target.value)}
              className={INPUT_CLASS}
            />
          </label>
          <button
            type="submit"
            disabled={minimumInvestmentUpdate.isLoading}
            className="btn-ink"
          >
            {minimumInvestmentUpdate.isLoading ? 'Saving...' : 'Update minimum'}
          </button>
        </form>
      </section>

      <BackendCapabilityNotice feature="Transfer-bank directory and CORE system date controls" />
    </div>
  );
}

function LoadingState({ label }: { label: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-10 text-sm text-gray-500">
      <Loader2 size={16} className="animate-spin" />
      {label}
    </div>
  );
}

function BooleanField({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      {label}
    </label>
  );
}

function getErrorMessage(error: unknown, fallback: string) {
  if (typeof error !== 'object' || error === null) return fallback;
  const data = 'data' in error ? error.data : undefined;
  if (typeof data === 'object' && data !== null) {
    if ('detail' in data && typeof data.detail === 'string') return data.detail;
    if ('statusMessage' in data && typeof data.statusMessage === 'string') return data.statusMessage;
  }
  return fallback;
}
