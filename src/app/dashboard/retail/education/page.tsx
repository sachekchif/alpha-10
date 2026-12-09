'use client';

import { RefreshCw, Plus, Layers, Eye, EyeOff, Search, AlertCircle, Trash2, Wifi, Loader2, Check, Pencil, ToggleLeft, ToggleRight, MoreVertical, GraduationCap } from 'lucide-react';
import { Hero } from '@/components/ui/Hero';
import { Pager } from '@/components/ui/Pager';
import { Pill, LiveStatus } from '@/components/ui/Record';
import { riskBadge } from '@/lib/risk';
import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Dropdown, Modal, Drawer, Select, Switch } from 'antd';
import {  } from 'lucide-react';
import { errorMessage } from '@/lib/apiError';
import { humanizeEnum } from '@/lib/labels';
import { listFrom } from '@/lib/listFrom';
import { RoleGuard } from '@/auth/components/RoleGuard';
import {
  useGetInvestmentEducationsQuery,
  useCreateInvestmentEducationMutation,
  useUpdateInvestmentEducationMutation,
  useDeleteInvestmentEducationMutation,
  InvestmentEducation,
  CreateInvestmentEducationRequest,
} from '@/auth/services/adminApi';
import { useToast } from '@/auth/components/ToastContainer';
import { TableSkeletonRows, TableSkeletonCol } from '@/components/TableSkeleton';

// ─── constants ────────────────────────────────────────────────────────────────
const RISK_LEVELS = ['Low', 'Medium', 'High', 'Very High'] as const;
type RiskLevel = typeof RISK_LEVELS[number];




const EDUCATION_TYPES = [
  { value: 'mutual_funds', label: 'Mutual Funds' },
  { value: 'investment_banking', label: 'Investment Banking' },
  { value: 'treasury_bills', label: 'Treasury Bills' },
  { value: 'fixed_deposit', label: 'Fixed Deposit' },
  { value: 'bonds', label: 'Bonds' },
  { value: 'equities', label: 'Equities' },
  { value: 'savings', label: 'Savings' },
  { value: 'eurobonds', label: 'Eurobonds' },
];

const TAG_OPTIONS = [
  { value: 'Beginner', label: 'Beginner' },
  { value: 'Intermediate', label: 'Intermediate' },
  { value: 'Advanced', label: 'Advanced' },
  { value: 'Expert', label: 'Expert' },
];

const CATEGORY_OPTIONS = [
  'Fixed Income', 'Equity', 'Money Market', 'Savings', 'Alternative', 'USD Investment', 'Investment Banking',
];

const EDUCATION_SKELETON_COLS: TableSkeletonCol[] = [
  { type: 'avatar' },
  { type: 'badge' },
  { type: 'badge' },
  { type: 'badge' },
  { type: 'actions' },
];

const emptyForm = (): CreateInvestmentEducationRequest & { category?: string; tags?: string } => ({
  code: 'mutual_funds',
  title: '',
  heroText: '',
  detailsText: '',
  howItWorksText: '',
  riskLevel: 'Low',
  capitalGuaranteed: false,
  returnsGuaranteed: false,
  withdrawalRestrictions: false,
  isActive: true,
  displayOrder: 0,
  category: 'Fixed Income',
  tags: 'Intermediate',
});

// ─── page guard ───────────────────────────────────────────────────────────────
export default function InvestmentEducationPage() {
  return (
    <RoleGuard allowedRoles={['SuperAdmin', 'Control']}>
      <InvestmentEducationContent />
    </RoleGuard>
  );
}

// ─── main content ─────────────────────────────────────────────────────────────
function isUnauthorized(error: unknown): boolean {
  const e = error as { status?: number; data?: { statusCode?: number } } | undefined;
  return e?.status === 401 || e?.data?.statusCode === 401;
}

function InvestmentEducationContent() {
  const router = useRouter();
  const toast = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [riskFilter, setRiskFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [pageNumber, setPageNumber] = useState(1);
  const PAGE_SIZE = 20;

  // Drawer & Form State
  const [drawerMode, setDrawerMode] = useState<'create' | 'edit' | null>(null);
  const [selectedItem, setSelectedItem] = useState<InvestmentEducation | null>(null);
  const [form, setForm] = useState<ReturnType<typeof emptyForm>>(emptyForm());
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [steps, setSteps] = useState<string[]>([]);

  // Delete
  const [deleteTarget, setDeleteTarget] = useState<InvestmentEducation | null>(null);

  // RTK Query
  const { data, isFetching, isError, error, refetch } = useGetInvestmentEducationsQuery();
  const [createItem, { isLoading: isCreating }] = useCreateInvestmentEducationMutation();
  const [updateItem, { isLoading: isUpdating }] = useUpdateInvestmentEducationMutation();
  const [deleteItem, { isLoading: isDeleting }] = useDeleteInvestmentEducationMutation();

  // Parse items from various API shapes
  const rawData = data?.data;
  const items = listFrom<InvestmentEducation>(rawData);
  // Client-side filter (remove once server-side search/filter is available)
  const filtered = useMemo(() => {
    return items.filter((i) => {
      const matchSearch =
        !searchQuery ||
        i.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        i.code?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        i.heroText?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        i.detailsText?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchType = typeFilter === 'All' || i.code?.toLowerCase() === typeFilter.toLowerCase();
      const matchRisk = riskFilter === 'All' || i.riskLevel === riskFilter;
      const matchStatus = statusFilter === 'All'
        ? true
        : statusFilter === 'Active'
          ? i.isActive === true
          : i.isActive === false;
      return matchSearch && matchType && matchRisk && matchStatus;
    });
  }, [items, searchQuery, typeFilter, riskFilter, statusFilter]);
  const totalCount = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const currentPage = Math.min(pageNumber, totalPages);
  const pageItems = useMemo(
    () => filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
    [filtered, currentPage],
  );

  // ── form helpers ────────────────────────────────────────────────────────────
  function validateForm() {
    const errors: Record<string, string> = {};
    if (!form.code.trim()) errors.code = 'Education type is required';
    if (!form.title.trim()) errors.title = 'Title is required';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }

  function openCreate() {
    const maxOrder = items.reduce((max, i) => Math.max(max, i.displayOrder ?? 0), 0);
    setForm({
      ...emptyForm(),
      code: 'mutual_funds',
      displayOrder: maxOrder + 1,
      category: 'Fixed Income',
      tags: 'Intermediate',
    });
    setSteps([
      'Choose a fund that matches your financial goals.',
      'Deposit funds into your preferred allocation.',
      'Track returns and reinvest earnings seamlessly.',
    ]);
    setFormErrors({});
    setSelectedItem(null);
    setDrawerMode('create');
  }

  function openEdit(item: InvestmentEducation) {
    const parsedSteps = item.howItWorksText
      ? item.howItWorksText.split('\n').map((s) => s.replace(/^\d+\.\s*/, '').trim()).filter(Boolean)
      : [];

    setForm({
      code: item.code ?? 'mutual_funds',
      title: item.title ?? '',
      heroText: item.heroText ?? '',
      detailsText: item.detailsText ?? '',
      howItWorksText: item.howItWorksText ?? '',
      riskLevel: item.riskLevel ?? 'Low',
      capitalGuaranteed: item.capitalGuaranteed ?? false,
      returnsGuaranteed: item.returnsGuaranteed ?? false,
      withdrawalRestrictions: item.withdrawalRestrictions ?? false,
      isActive: item.isActive ?? true,
      displayOrder: item.displayOrder ?? 0,
      category: 'Fixed Income',
      tags: 'Intermediate',
    });
    setSteps(parsedSteps.length > 0 ? parsedSteps : ['Choose a fund that matches your goals.']);
    setFormErrors({});
    setSelectedItem(item);
    setDrawerMode('edit');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validateForm()) return;
    try {
      // category and tags are form-only fields the API does not accept.
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { category, tags, ...apiPayload } = form;
      const formattedSteps = steps
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s, idx) => `${idx + 1}. ${s}`)
        .join('\n');

      const formattedPayload: CreateInvestmentEducationRequest = {
        ...apiPayload,
        code: apiPayload.code.trim().toLowerCase().replace(/\s+/g, '_'),
        title: apiPayload.title.trim(),
        heroText: apiPayload.heroText?.trim() || '',
        detailsText: apiPayload.detailsText?.trim() || '',
        howItWorksText: formattedSteps || apiPayload.howItWorksText?.trim() || '',
      };

      if (drawerMode === 'create') {
        await createItem(formattedPayload).unwrap();
        toast.success('Education content created successfully.', 'Created');
      } else if (selectedItem) {
        await updateItem({ id: selectedItem.id, body: formattedPayload }).unwrap();
        toast.success('Education content updated successfully.', 'Updated');
      }
      setDrawerMode(null);
    } catch (err) {
      toast.error(errorMessage(err) || 'Operation failed.', 'Error');
    }
  }

  async function handleToggleActive(item: InvestmentEducation) {
    try {
      const payload: CreateInvestmentEducationRequest = {
        code: item.code ?? '',
        title: item.title ?? '',
        heroText: item.heroText ?? '',
        detailsText: item.detailsText ?? '',
        howItWorksText: item.howItWorksText ?? '',
        riskLevel: item.riskLevel ?? 'Low',
        capitalGuaranteed: item.capitalGuaranteed ?? false,
        returnsGuaranteed: item.returnsGuaranteed ?? false,
        withdrawalRestrictions: item.withdrawalRestrictions ?? false,
        isActive: !item.isActive,
        displayOrder: item.displayOrder ?? 0,
      };
      await updateItem({ id: item.id, body: payload }).unwrap();
      toast.success(
        `"${item.title}" ${!item.isActive ? 'published' : 'set to draft'}.`,
        !item.isActive ? 'Published' : 'Unpublished',
      );
    } catch (err) {
      toast.error(errorMessage(err) || 'Toggle failed.', 'Error');
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      await deleteItem(deleteTarget.id).unwrap();
      toast.success(`"${deleteTarget.title}" has been deleted.`, 'Deleted');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(errorMessage(err) || 'Delete failed.', 'Delete Failed');
    }
  }

  // ── render ──────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-2.5 pb-8 w-full">

      <Hero
        title="Investment Previews"
        subtitle="Pre-investment summaries shown in the app, with risk parameters for retail investors"
        loading={isFetching && items.length === 0}
        error={isError}
        actions={
          <>
            <button
            onClick={() => refetch()}
            className="btn-quiet"
          >
            <RefreshCw size={13} className={isFetching ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
          <button
            id="create-education-btn"
            onClick={openCreate}
            className="btn-ink"
          >
            <Plus size={14} /> Add Preview
          </button>
          </>
        }
        stats={[
          { label: 'Investment previews', value: items.length, hint: 'Everything in the library', icon: <Layers size={18} /> },
          { label: 'Live in the app', value: items.filter((x) => x.isActive).length, hint: 'Customers can see these now', icon: <Eye size={18} /> },
          { label: 'Hidden', value: items.filter((x) => !x.isActive).length, hint: 'Drafts and switched-off previews', icon: <EyeOff size={18} /> },
        ]}
      />

      {/* ── Main Content Card (Audit Ledger Style) ────────────────────────── */}
      <div className="flex flex-col">

        {/* Filters Toolbar */}
        <div className="table-toolbar mb-1">
          {/* Search */}
          <div className="relative min-w-[200px] flex-1 max-w-xs">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" size={13} />
            <input
              type="text"
              placeholder="Search title, code, summary..."
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setPageNumber(1); }}
              className="w-full pl-8 pr-3 py-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded text-xs text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#961A1C]"
            />
          </div>

          {/* Module Type Filter */}
          <Select
            size="small"
            value={typeFilter}
            onChange={(val) => { setTypeFilter(val); setPageNumber(1); }}
            className="w-36 text-xs"
            options={[
              { value: 'All', label: 'All Overviews' },
              ...EDUCATION_TYPES.map((t) => ({ value: t.value, label: t.label })),
            ]}
          />

          {/* Risk Filter */}
          <Select
            size="small"
            value={riskFilter}
            onChange={(val) => { setRiskFilter(val); setPageNumber(1); }}
            className="w-28 text-xs"
            options={[
              { value: 'All', label: 'All Risks' },
              ...RISK_LEVELS.map((r) => ({ value: r, label: `${r} Risk` })),
            ]}
          />

          {/* Status Filter */}
          <Select
            size="small"
            value={statusFilter}
            onChange={(val) => { setStatusFilter(val); setPageNumber(1); }}
            className="w-28 text-xs"
            options={[
              { value: 'All', label: 'All Statuses' },
              { value: 'Active', label: 'Active only' },
              { value: 'Inactive', label: 'Draft only' },
            ]}
          />

          {/* Reset Filters */}
          {(searchQuery || typeFilter !== 'All' || riskFilter !== 'All' || statusFilter !== 'All') && (
            <button
              onClick={() => {
                setSearchQuery('');
                setTypeFilter('All');
                setRiskFilter('All');
                setStatusFilter('All');
                setPageNumber(1);
              }}
              className="text-[11px] text-gray-500 hover:text-[#961A1C] underline font-medium cursor-pointer ml-auto"
            >
              Reset filters
            </button>
          )}
        </div>

        {/* Content Table */}
        <div className="min-h-[300px]">
          {isError ? (
            <div className="flex flex-col items-center justify-center py-16 px-6 gap-3 text-center">
              <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/40 flex items-center justify-center">
                <AlertCircle size={20} className="text-[#961A1C]" />
              </div>
              <div className="max-w-md">
                <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                  {isUnauthorized(error)
                    ? 'Permission denied'
                    : 'Failed to load investment overviews'}
                </h4>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {errorMessage(error) ||
                    "You don't have permission to manage investment previews. Ask a Super Admin to grant access in Roles & Permissions."}
                </p>
              </div>
              <button
                onClick={() => refetch()}
                className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-gray-950 hover:bg-gray-800 text-white rounded-md text-xs font-semibold shadow-2xs transition cursor-pointer"
              >
                <span>Retry Fetch</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="platform-table w-full text-left text-xs border-collapse">
                <thead>
                  <tr>
                    <th>Investment</th>
                    <th>Risk</th>
                    <th>What to expect</th>
                    <th>Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800 font-sans">
                  {isFetching ? (
                    <TableSkeletonRows rows={7} columns={EDUCATION_SKELETON_COLS} />
                  ) : filtered.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8">
                        <EmptyState onCreateClick={openCreate} hasSearch={Boolean(searchQuery || typeFilter !== 'All' || riskFilter !== 'All' || statusFilter !== 'All')} />
                      </td>
                    </tr>
                  ) : (
                    pageItems.map((item) => (
                      <EducationRow
                        key={item.id}
                        item={item}
                        onView={() => router.push(`/dashboard/retail/education/${item.id}`)}
                        onEdit={() => openEdit(item)}
                        onDelete={() => setDeleteTarget(item)}
                        onToggle={() => handleToggleActive(item)}
                      />
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {!isFetching && !isError && filtered.length > 0 && (
          <Pager page={currentPage} pageSize={PAGE_SIZE} total={totalCount} onChange={setPageNumber} />
        )}
      </div>

      {/* ── Create / Edit Drawer (Ant Design Drawer) ────────────────────── */}
      <Drawer
        open={Boolean(drawerMode)}
        onClose={() => setDrawerMode(null)}
        width={560}
        destroyOnClose
        maskClosable={false}
        className="dark:bg-gray-900"
        title={
          <div className="flex items-center justify-between  text-gray-900 dark:text-white">
            <div className="flex items-center gap-3">
              <div>
                <h3 className="text-md font-semibold text-gray-900 dark:text-white">
                  {drawerMode === 'create' ? 'Add Investment Preview' : 'Edit Investment Preview'}
                </h3>
              </div>
            </div>
          </div>
        }
      >
        <form onSubmit={handleSubmit} className="flex flex-col h-full">

          <div className="flex-1 overflow-y-auto space-y-5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {/* Tag Badge Display & Dropdown */}
            <div className="flex items-center justify-between gap-3">
              <div className="inline-flex items-center px-3 py-1 rounded-md text-xs font-bold border border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 bg-red-50/50 dark:bg-red-950/30">
                {form.tags || 'Intermediate'}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500 font-medium">Tag Level:</span>
                <Select
                  value={form.tags || 'Intermediate'}
                  onChange={(val) => setForm({ ...form, tags: val })}
                  options={TAG_OPTIONS}
                  className="w-36 text-xs"
                  size="small"
                />
              </div>
            </div>

            {/* Title Field (Large heading style like on app) */}
            <div>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Title (e.g. Understanding Mutual Funds)"
                className={`w-full text-xl sm:text-2xl font-bold bg-transparent text-gray-900 dark:text-white border-b-2 border-dashed focus:border-solid border-gray-300 dark:border-gray-700 py-1.5 focus:border-[#961A1C] outline-none transition placeholder:text-gray-300 dark:placeholder:text-gray-600 ${formErrors.title ? 'border-red-500' : ''
                  }`}
              />
              {formErrors.title && <p className="text-xs text-red-500 mt-1">{formErrors.title}</p>}
              <p className="text-[11px] text-gray-400 mt-1">12 min read · Retail investor app header</p>
            </div>

            {/* Education Type (Slug/Code Dropdown) & Category Dropdown */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                  Education Type *
                </label>
                <Select
                  value={form.code || 'mutual_funds'}
                  onChange={(val) => setForm({ ...form, code: val })}
                  options={EDUCATION_TYPES}
                  className="w-full"
                />
                {formErrors.code && <p className="text-xs text-red-500 mt-1">{formErrors.code}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                  Category Type
                </label>
                <Select
                  value={form.category || CATEGORY_OPTIONS[0]}
                  onChange={(val) => setForm({ ...form, category: val })}
                  options={CATEGORY_OPTIONS.map((c) => ({ value: c, label: c }))}
                  className="w-full"
                />
              </div>
            </div>

            {/* Hero & Overview Text */}
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                  Hero Headline
                </label>
                <textarea
                  rows={2}
                  value={form.heroText}
                  onChange={(e) => setForm({ ...form, heroText: e.target.value })}
                  className="w-full bg-gray-50 dark:bg-gray-800/60 text-gray-900 dark:text-white border border-gray-200 dark:border-gray-700 rounded-xl p-3 text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-[#961A1C] resize-none"
                  placeholder="A mutual fund pools money from many investors..."
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                  Full Details & Description
                </label>
                <textarea
                  rows={3}
                  value={form.detailsText}
                  onChange={(e) => setForm({ ...form, detailsText: e.target.value })}
                  className="w-full bg-gray-50 dark:bg-gray-800/60 text-gray-900 dark:text-white border border-gray-200 dark:border-gray-700 rounded-xl p-3 text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-[#961A1C] resize-none"
                  placeholder="On Alpha10, mutual funds are a good starting point if you want broad exposure..."
                />
              </div>
            </div>

            {/* How It Works Section - Connected Steps */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="block text-xs font-bold text-gray-800 dark:text-gray-200 uppercase tracking-wider">
                  How It Works (Steps)
                </label>
                <button
                  type="button"
                  onClick={() => setSteps([...steps, ''])}
                  className="flex items-center gap-1 text-xs text-[#961A1C] hover:underline font-semibold"
                >
                  <Plus size={13} /> Add Step
                </button>
              </div>

              <div className="relative pl-6 space-y-4">
                {/* Vertical Connecting Line */}
                {steps.length > 1 && (
                  <div className="absolute left-3 top-3 bottom-3 w-0.5 bg-gray-200 dark:bg-gray-700" />
                )}

                {steps.map((stepText, idx) => (
                  <div key={idx} className="relative flex items-center gap-3 group">
                    {/* Step Badge */}
                    <div className="absolute -left-6 z-10 w-6 h-6 rounded-full bg-[#961A1C] text-white text-xs font-bold flex items-center justify-center shadow-xs">
                      {idx + 1}
                    </div>

                    <div className="flex-1 flex items-center gap-2">
                      <input
                        type="text"
                        value={stepText}
                        onChange={(e) => {
                          const updated = [...steps];
                          updated[idx] = e.target.value;
                          setSteps(updated);
                        }}
                        placeholder={`Step ${idx + 1} description...`}
                        className="w-full bg-gray-50 dark:bg-gray-800/60 text-gray-900 dark:text-white border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2 text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-[#961A1C]"
                      />
                      {steps.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setSteps(steps.filter((_, i) => i !== idx))}
                          className="text-gray-400 hover:text-red-500 p-1 rounded-lg transition"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Risk Level with Wifi icon */}
            <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-700">
              <div className="flex items-center gap-2 mb-3">
                <Wifi size={16} className="text-[#961A1C]" />
                <span className="text-xs font-bold text-gray-800 dark:text-gray-200 uppercase tracking-wider">
                  Risk Level
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {RISK_LEVELS.map((r) => {
                  const active = form.riskLevel === r;
                  const wifiColors: Record<RiskLevel, string> = {
                    Low: 'text-emerald-700 bg-emerald-50 border-emerald-300 dark:bg-emerald-950/40 dark:border-emerald-800',
                    Medium: 'text-amber-700 bg-amber-50 border-amber-300 dark:bg-amber-950/40 dark:border-amber-800',
                    High: 'text-orange-700 bg-orange-50 border-orange-300 dark:bg-orange-950/40 dark:border-orange-800',
                    'Very High': 'text-red-700 bg-red-50 border-red-300 dark:bg-red-950/40 dark:border-red-800',
                  };
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setForm({ ...form, riskLevel: r })}
                      className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${active
                        ? `${wifiColors[r]} ring-2 ring-current shadow-xs`
                        : 'bg-white dark:bg-gray-800 text-gray-500 border-gray-200 dark:border-gray-700 hover:border-gray-300'
                        }`}
                    >
                      <Wifi size={13} className={active ? 'animate-pulse' : 'opacity-60'} />
                      <span>{r}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Capital, Returns, Withdrawal Questions */}
            <div className="space-y-3">
              {/* Capital */}
              <div className="flex items-center justify-between p-3.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                <div className="pr-3">
                  <p className="text-xs font-medium text-gray-800 dark:text-gray-200">
                    Would the user need capital for this investment?
                  </p>
                  <p className="text-[10px] text-gray-400 mt-0.5">Capital Guaranteed</p>
                </div>
                <Switch
                  checked={form.capitalGuaranteed}
                  onChange={(checked) => setForm({ ...form, capitalGuaranteed: checked })}
                />
              </div>

              {/* Returns */}
              <div className="flex items-center justify-between p-3.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                <div className="pr-3">
                  <p className="text-xs font-medium text-gray-800 dark:text-gray-200">
                    Does the user get an assured ROI?
                  </p>
                  <p className="text-[10px] text-gray-400 mt-0.5">Returns Guaranteed</p>
                </div>
                <Switch
                  checked={form.returnsGuaranteed}
                  onChange={(checked) => setForm({ ...form, returnsGuaranteed: checked })}
                />
              </div>

              {/* Withdrawal */}
              <div className="flex items-center justify-between p-3.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                <div className="pr-3">
                  <p className="text-xs font-medium text-gray-800 dark:text-gray-200">
                    Would the user have restrictions on withdrawal?
                  </p>
                  <p className="text-[10px] text-gray-400 mt-0.5">Withdrawal Restrictions</p>
                </div>
                <Switch
                  checked={form.withdrawalRestrictions}
                  onChange={(checked) => setForm({ ...form, withdrawalRestrictions: checked })}
                />
              </div>
            </div>

            {/* Active Status Section */}
            <div className="p-4 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-800/40">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-emerald-800 dark:text-emerald-400 uppercase tracking-wider block">
                    Active
                  </span>
                  <p className="text-xs font-medium text-gray-700 dark:text-gray-300 mt-0.5">
                    Retail users can now see this investment overview
                  </p>
                </div>
                <Switch
                  checked={form.isActive}
                  onChange={(checked) => setForm({ ...form, isActive: checked })}
                />
              </div>
            </div>
          </div>

          {/* Sticky Bottom Action Button (Styled like mobile app primary button) */}
          <div className="sticky bottom-0 bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800 pt-4 pb-1 mt-4">
            <button
              type="submit"
              disabled={isCreating || isUpdating}
              className="px-2 py-3.5 px-4 bg-gray-950 hover:bg-gray-800 text-white rounded-sm shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {isCreating || isUpdating ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Check size={16} />
              )}
              <span>{drawerMode === 'create' ? 'Publish Overview' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </Drawer>

      {/* ── Delete Confirmation Modal (Ant Design Modal) ──────────────────── */}
      <Modal
        open={Boolean(deleteTarget)}
        onCancel={() => setDeleteTarget(null)}
        footer={null}
        width={420}
        centered
        destroyOnClose
        maskClosable={false}
      >
        <div className="py-2 text-center">
          <div className="flex justify-center mb-4">
            <div className="w-14 h-14 rounded-full bg-red-50 dark:bg-red-900/30 flex items-center justify-center text-red-500">
              <Trash2 size={24} />
            </div>
          </div>
          <h3 className="text-base font-bold text-center text-gray-900 dark:text-white mb-2">Delete Overview</h3>
          <p className="text-center text-gray-500 dark:text-gray-400 mb-1 text-sm">
            You are about to permanently delete:
          </p>
          <p className="text-center text-sm font-bold text-gray-800 dark:text-white mb-4">
            &ldquo;{deleteTarget?.title}&rdquo;
          </p>
          <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-800 rounded-lg px-4 py-2.5 mb-5">
            <p className="text-xs text-amber-700 dark:text-amber-400 text-center">
              Enrolled investors will lose access to this content. This action cannot be undone.
            </p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => setDeleteTarget(null)}
              className="flex-1 py-2.5 px-4 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-800 dark:text-white font-semibold rounded-xl transition-colors text-sm cursor-pointer"
            >
              Keep It
            </button>
            <button
              onClick={handleDelete}
              disabled={isDeleting}
              className="flex-1 py-2.5 px-4 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-xl transition-colors text-sm disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
            >
              {isDeleting ? <><Loader2 size={14} className="animate-spin" /> Deleting…</> : 'Delete Overview'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ─── Sub-components ────────────────────────────────────────────────────────────


function EducationRow({
  item, onView, onEdit, onDelete, onToggle,
}: {
  item: InvestmentEducation;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onToggle: () => void;
}) {
  const risk = (item.riskLevel || 'Low') as RiskLevel;

  const formatModuleCode = (code?: string) => {
    if (!code) return '—';
    const found = EDUCATION_TYPES.find((t) => t.value === code);
    if (found) return found.label;
    return humanizeEnum(code);
  };


  return (
    <tr className="group">
      <td className="min-w-[220px]">
        <div className="flex items-center gap-3.5">
          <div className="min-w-0">
            <button onClick={onView} className="block max-w-[240px] cursor-pointer truncate text-left text-[15px] font-semibold text-gray-950 hover:text-[#961A1C] dark:text-white">
              {item.title}
            </button>
            <p className="mt-0.5 text-[13px] text-gray-500">{formatModuleCode(item.code)}</p>
          </div>
        </div>
      </td>
      <td className="whitespace-nowrap">
        <Pill tone={riskBadge(item.riskLevel).tone}>{riskBadge(item.riskLevel).label}</Pill>
      </td>
      <td>
        <div className="flex flex-col gap-1">
          <Pill tone={item.capitalGuaranteed ? 'good' : 'warn'}>{item.capitalGuaranteed ? 'Capital guaranteed' : 'Capital at risk'}</Pill>
          <Pill tone={item.returnsGuaranteed ? 'good' : 'off'}>{item.returnsGuaranteed ? 'Fixed returns' : 'Returns vary'}</Pill>
          <Pill tone={item.withdrawalRestrictions ? 'warn' : 'off'}>{item.withdrawalRestrictions ? 'Withdrawals restricted' : 'Withdraw anytime'}</Pill>
        </div>
      </td>
      <td className="whitespace-nowrap">
        <LiveStatus live={item.isActive} offLabel="Draft" />
      </td>
      {/* Sticky Right Actions Column */}
      <td className="text-right whitespace-nowrap">
        <div className="flex items-center justify-end gap-1.5">
          <button
            onClick={onView}
            className="btn-ink btn-ink--sm"
          >
            Details
          </button>
          <Dropdown
            menu={{
              items: [
                {
                  key: 'view',
                  label: 'View Details',
                  icon: <Eye size={13} />,
                  onClick: onView,
                },
                {
                  key: 'edit',
                  label: 'Edit Content',
                  icon: <Pencil size={13} />,
                  onClick: onEdit,
                },
                {
                  key: 'toggle',
                  label: item.isActive ? 'Set to Draft' : 'Publish Overview',
                  icon: item.isActive ? <ToggleLeft size={13} /> : <ToggleRight size={13} />,
                  onClick: onToggle,
                },
                {
                  type: 'divider',
                },
                {
                  key: 'delete',
                  label: 'Delete Overview',
                  icon: <Trash2 size={13} />,
                  danger: true,
                  onClick: onDelete,
                },
              ],
            }}
            trigger={['click']}
            placement="bottomRight"
          >
            <button
              className="p-1 rounded text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer"
              title="More options"
            >
              <MoreVertical size={13} />
            </button>
          </Dropdown>
        </div>
      </td>
    </tr>
  );
}

function EmptyState({ onCreateClick, hasSearch }: { onCreateClick: () => void; hasSearch: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-4 text-gray-400">
      <div className="w-16 h-16 rounded-2xl bg-gray-50 dark:bg-gray-700/40 flex items-center justify-center">
        <GraduationCap size={28} className="opacity-50" />
      </div>
      <div className="text-center">
        <p className="text-sm font-semibold text-gray-600 dark:text-gray-300">
          {hasSearch ? 'No previews match your search' : 'No investment previews yet'}
        </p>
        <p className="text-xs text-gray-400 mt-1">
          {hasSearch ? 'Try a different search term or clear your filters.' : 'Create your first investment preview to show users how an investment works.'}
        </p>
      </div>
      {!hasSearch && (
        <button
          onClick={onCreateClick}
          className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-gray-950 hover:bg-gray-800 rounded-lg shadow-sm transition"
        >
          <Plus size={14} /> Create First Overview
        </button>
      )}
    </div>
  );
}

