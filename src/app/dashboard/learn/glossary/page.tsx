'use client';

import { RefreshCw, Plus, Layers, Eye, EyeOff, Search, AlertCircle, BookMarked, Loader2, Check, Trash2, Pencil, MoreHorizontal } from 'lucide-react';
import { Hero } from '@/components/ui/Hero';
import { Pager } from '@/components/ui/Pager';
import { LiveStatus } from '@/components/ui/Record';
import type { ApiFailure } from '@/lib/apiError';
import React, { useState, useMemo } from 'react';
import { Drawer, Modal, Select, Switch, Dropdown } from 'antd';
import {  } from 'lucide-react';
import { RoleGuard } from '@/auth/components/RoleGuard';
import {
  useGetLearnGlossaryQuery,
  useCreateLearnGlossaryMutation,
  useUpdateLearnGlossaryMutation,
  useDeleteLearnGlossaryMutation,
  LearnGlossaryTerm,
  CreateLearnGlossaryRequest,
} from '@/auth/services/adminApi';
import { useToast } from '@/auth/components/ToastContainer';
import { TableSkeletonRows, TableSkeletonCol } from '@/components/TableSkeleton';

function extractGlossary(data: unknown): LearnGlossaryTerm[] {
  if (!data) return [];
  const outer = data as { data?: unknown };
  const raw = (outer.data !== undefined ? outer.data : data) as Record<string, unknown> | unknown[];
  if (Array.isArray(raw)) return raw as LearnGlossaryTerm[];
  if (Array.isArray(raw?.items)) return raw.items as LearnGlossaryTerm[];
  if (Array.isArray(raw?.data)) return raw.data as LearnGlossaryTerm[];
  return [];
}

const emptyGlossaryForm = (): CreateLearnGlossaryRequest => ({
  term: '',
  definition: '',
  displayOrder: 1,
  isActive: true,
});

const GLOSSARY_SKELETON_COLS: TableSkeletonCol[] = [
  { type: 'avatar' },
  { type: 'text' },
  { type: 'badge' },
  { type: 'actions' },
];

export default function GlossaryManagementPage() {
  return (
    <RoleGuard allowedRoles={['SuperAdmin', 'Control']}>
      <GlossaryManagementContent />
    </RoleGuard>
  );
}

function GlossaryManagementContent() {
  const toast = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Inactive'>('All');
  const [pageNumber, setPageNumber] = useState(1);
  const PAGE_SIZE = 20;

  // Drawer / Form state
  const [drawerMode, setDrawerMode] = useState<'create' | 'edit' | null>(null);
  const [selectedTerm, setSelectedTerm] = useState<LearnGlossaryTerm | null>(null);
  const [form, setForm] = useState<CreateLearnGlossaryRequest>(emptyGlossaryForm());
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [backendError, setBackendError] = useState<string | null>(null);

  // View details drawer state
  const [viewTerm, setViewTerm] = useState<LearnGlossaryTerm | null>(null);

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState<LearnGlossaryTerm | null>(null);

  // RTK Query
  const { data, isFetching, isError, error, refetch } = useGetLearnGlossaryQuery();
  const [createTerm, { isLoading: isCreating }] = useCreateLearnGlossaryMutation();
  const [updateTerm, { isLoading: isUpdating }] = useUpdateLearnGlossaryMutation();
  const [deleteTerm, { isLoading: isDeleting }] = useDeleteLearnGlossaryMutation();

  const glossaryTerms = useMemo(() => extractGlossary(data), [data]);

  const filteredTerms = useMemo(() => {
    return glossaryTerms.filter((g) => {
      const matchSearch =
        !searchQuery ||
        g.term?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        g.definition?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchStatus =
        statusFilter === 'All'
          ? true
          : statusFilter === 'Active'
          ? g.isActive === true
          : g.isActive === false;
      return matchSearch && matchStatus;
    });
  }, [glossaryTerms, searchQuery, statusFilter]);

  const totalCount = filteredTerms.length;
  const paginatedTerms = useMemo(() => {
    const start = (pageNumber - 1) * PAGE_SIZE;
    return filteredTerms.slice(start, start + PAGE_SIZE);
  }, [filteredTerms, pageNumber, PAGE_SIZE]);

  // Handlers
  const handleOpenCreate = () => {
    const maxOrder = glossaryTerms.reduce((max, t) => Math.max(max, t.displayOrder ?? 0), 0);
    setSelectedTerm(null);
    setForm({
      term: '',
      definition: '',
      displayOrder: maxOrder + 1,
      isActive: true,
    });
    setFormErrors({});
    setBackendError(null);
    setDrawerMode('create');
  };

  const handleOpenEdit = (term: LearnGlossaryTerm) => {
    setSelectedTerm(term);
    setForm({
      term: term.term || '',
      definition: term.definition || '',
      displayOrder: term.displayOrder ?? 1,
      isActive: term.isActive ?? true,
    });
    setFormErrors({});
    setBackendError(null);
    setDrawerMode('edit');
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!form.term.trim()) errors.term = 'Term title is required';
    if (!form.definition.trim()) errors.definition = 'Definition is required';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    setBackendError(null);

    try {
      if (drawerMode === 'create') {
        await createTerm(form).unwrap();
        toast.success(`Glossary term "${form.term}" added.`, 'Term Created');
      } else if (drawerMode === 'edit' && selectedTerm) {
        await updateTerm({ id: selectedTerm.id, body: form }).unwrap();
        toast.success(`Glossary term "${form.term}" updated.`, 'Term Updated');
      }
      setDrawerMode(null);
      refetch();
    } catch (caught: unknown) {
      const err = caught as ApiFailure;
      const msg =
        err?.data?.statusMessage ||
        err?.data?.message ||
        err?.data?.title ||
        'Failed to save glossary term.';
      setBackendError(msg);
      toast.error(msg, 'Save Failed');
    }
  };

  const handleToggleActive = async (term: LearnGlossaryTerm) => {
    try {
      await updateTerm({
        id: term.id,
        body: {
          term: term.term,
          definition: term.definition,
          displayOrder: term.displayOrder,
          isActive: !term.isActive,
        },
      }).unwrap();
      toast.success(
        `Term "${term.term}" is now ${!term.isActive ? 'Active' : 'Hidden'}.`,
        'Status Updated'
      );
      refetch();
    } catch (caught: unknown) {
      const err = caught as ApiFailure;
      toast.error('Failed to update term status.', 'Update Error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteTerm(deleteTarget.id).unwrap();
      toast.success(`Glossary term "${deleteTarget.term}" deleted.`, 'Term Deleted');
      setDeleteTarget(null);
      refetch();
    } catch (caught: unknown) {
      const err = caught as ApiFailure;
      const msg = err?.data?.statusMessage || err?.data?.message || err?.data?.title || 'Failed to delete term.';
      toast.error(msg, 'Delete Failed');
    }
  };

  return (
    <div className="space-y-4 pb-12 w-full font-sans">
      <Hero
        title="Financial Glossary"
        subtitle="Maintain financial terminology definitions for investor education and quick mobile lookup"
        loading={isFetching && glossaryTerms.length === 0}
        error={isError}
        actions={
          <>
            <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="btn-quiet"
          >
            <RefreshCw size={13} className={isFetching ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
          <button
            onClick={handleOpenCreate}
            className="btn-ink"
          >
            <Plus size={14} /> Add Term
          </button>
          </>
        }
        stats={[
          { label: 'Glossary terms', value: glossaryTerms.length, hint: 'Everything in the library', icon: <Layers size={18} /> },
          { label: 'Live in the app', value: glossaryTerms.filter((x) => x.isActive).length, hint: 'Customers can see these now', icon: <Eye size={18} /> },
          { label: 'Hidden', value: glossaryTerms.filter((x) => !x.isActive).length, hint: 'Drafts and switched-off terms', icon: <EyeOff size={18} /> },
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
              placeholder="Search terminology or definition..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPageNumber(1);
              }}
              className="w-full pl-8 pr-3 py-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded text-xs text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#961A1C]"
            />
          </div>

          {/* Status Filter */}
          <Select
            size="small"
            value={statusFilter}
            onChange={(val: 'All' | 'Active' | 'Inactive') => {
              setStatusFilter(val);
              setPageNumber(1);
            }}
            className="w-32 text-xs"
            options={[
              { value: 'All', label: 'All Statuses' },
              { value: 'Active', label: 'Active only' },
              { value: 'Inactive', label: 'Hidden only' },
            ]}
          />

          {/* Reset Filters */}
          {(searchQuery || statusFilter !== 'All') && (
            <button
              onClick={() => {
                setSearchQuery('');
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
                  Failed to load glossary
                </h4>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {(error as ApiFailure | undefined)?.data?.statusMessage ||
                    'An error occurred while fetching glossary records.'}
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
                    <th>Term</th>
                    <th>Definition</th>
                    <th>Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-800 font-sans">
                  {isFetching ? (
                    <TableSkeletonRows rows={7} columns={GLOSSARY_SKELETON_COLS} />
                  ) : filteredTerms.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-8 text-center">
                        <BookMarked className="mx-auto text-gray-300 dark:text-gray-600 mb-2" size={36} />
                        <h4 className="text-sm font-semibold text-gray-900 dark:text-white">No glossary terms found</h4>
                        <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
                          {searchQuery || statusFilter !== 'All'
                            ? 'No terms match your current filter settings.'
                            : 'No glossary definitions added yet. Click "+ Add Term" to create your first entry.'}
                        </p>
                      </td>
                    </tr>
                  ) : (
                    paginatedTerms.map((term) => (
                      <GlossaryRow
                        key={term.id}
                        term={term}
                        onView={() => setViewTerm(term)}
                        onEdit={() => handleOpenEdit(term)}
                        onDelete={() => setDeleteTarget(term)}
                        onToggle={() => handleToggleActive(term)}
                      />
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {!isFetching && !isError && filteredTerms.length > 0 && (
          <Pager page={pageNumber} pageSize={PAGE_SIZE} total={totalCount} onChange={setPageNumber} />
        )}
      </div>

      {/* ── Create / Edit Drawer ──────────────────────────────────────────── */}
      <Drawer
        open={Boolean(drawerMode)}
        onClose={() => setDrawerMode(null)}
        size={480}
        destroyOnClose
        maskClosable={false}
        className="dark:bg-gray-900"
        title={
          <div className="flex items-center gap-2 text-gray-900 dark:text-white">
            <BookMarked size={18} className="text-[#961A1C]" />
            <h3 className="text-sm font-semibold">
              {drawerMode === 'create' ? 'Add Glossary Term' : 'Edit Glossary Term'}
            </h3>
          </div>
        }
      >
        <form onSubmit={handleSubmit} className="flex flex-col h-full">
          <div className="flex-1 overflow-y-auto space-y-4">
            {backendError && (
              <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/40 rounded text-xs text-red-600 dark:text-red-400">
                {backendError}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Term Title *
              </label>
              <input
                type="text"
                value={form.term}
                onChange={(e) => setForm({ ...form, term: e.target.value })}
                placeholder="e.g. Yield to Maturity (YTM)"
                className={`w-full px-3 py-2 bg-white dark:bg-gray-800 border rounded-md text-xs text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#961A1C] ${
                  formErrors.term ? 'border-red-500' : 'border-gray-200 dark:border-gray-700'
                }`}
              />
              {formErrors.term && <p className="text-xs text-red-500 mt-1">{formErrors.term}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Definition &amp; Plain-English Explanation *
              </label>
              <textarea
                rows={5}
                value={form.definition}
                onChange={(e) => setForm({ ...form, definition: e.target.value })}
                placeholder="Explain this financial concept clearly for a retail investor..."
                className={`w-full px-3 py-2 bg-white dark:bg-gray-800 border rounded-md text-xs text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#961A1C] ${
                  formErrors.definition ? 'border-red-500' : 'border-gray-200 dark:border-gray-700'
                }`}
              />
              {formErrors.definition && (
                <p className="text-xs text-red-500 mt-1">{formErrors.definition}</p>
              )}
            </div>

            <div className="p-3 rounded-md bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-800/40">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-emerald-800 dark:text-emerald-400 block">
                    Active Status
                  </span>
                  <p className="text-[11px] text-gray-600 dark:text-gray-300 mt-0.5">
                    Make this definition available for search in mobile dictionary
                  </p>
                </div>
                <Switch
                  checked={form.isActive}
                  onChange={(checked) => setForm({ ...form, isActive: checked })}
                />
              </div>
            </div>
          </div>

          <div className="sticky bottom-0 bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800 pt-3">
            <button
              type="submit"
              disabled={isCreating || isUpdating}
              className="w-full py-2 px-4 bg-gray-950 hover:bg-gray-800 text-white rounded-md text-xs font-semibold shadow-xs transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {isCreating || isUpdating ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Check size={14} />
              )}
              <span>{drawerMode === 'create' ? 'Save Term' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </Drawer>

      {/* ── Glossary Details Drawer ───────────────────────────────────────── */}
      <GlossaryDetailsDrawer
        term={viewTerm}
        onClose={() => setViewTerm(null)}
        onEdit={(t) => {
          setViewTerm(null);
          handleOpenEdit(t);
        }}
      />

      {/* ── Delete Confirmation Modal ─────────────────────────────────────── */}
      <Modal
        open={Boolean(deleteTarget)}
        onCancel={() => setDeleteTarget(null)}
        footer={null}
        width={400}
        centered
        destroyOnClose
        className="dark:bg-gray-900"
      >
        <div className="p-4 text-center">
          <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/40 flex items-center justify-center mx-auto mb-3">
            <Trash2 size={20} className="text-[#961A1C]" />
          </div>
          <h3 className="text-sm font-bold text-gray-900 dark:text-white">Delete Glossary Term</h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Are you sure you want to delete{' '}
            <strong className="text-gray-800 dark:text-gray-200">&ldquo;{deleteTarget?.term}&rdquo;</strong>?
          </p>
          <div className="flex items-center justify-center gap-2 mt-4">
            <button
              onClick={() => setDeleteTarget(null)}
              className="px-3 py-1.5 rounded-md border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={handleDelete}
              disabled={isDeleting}
              className="px-3 py-1.5 rounded-md bg-gray-950 hover:bg-gray-800 text-white text-xs font-semibold shadow-xs transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {isDeleting && <Loader2 size={13} className="animate-spin" />}
              <span>Delete</span>
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function GlossaryRow({
  term,
  onView,
  onEdit,
  onDelete,
  onToggle,
}: {
  term: LearnGlossaryTerm;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onToggle: () => void;
}) {

  return (
    <tr className="group">
      <td className="min-w-[190px]">
        <div className="flex items-center gap-3.5">
          <div className="min-w-0">
            <button onClick={onView} className="block max-w-[240px] cursor-pointer truncate text-left text-[15px] font-semibold text-gray-950 hover:text-[#961A1C] dark:text-white">
              {term.term}
            </button>
          </div>
        </div>
      </td>
      <td className="min-w-[240px]">
        <p className="line-clamp-2 max-w-xl text-[13px] leading-relaxed text-gray-700 dark:text-gray-300">{term.definition}</p>
      </td>
      <td className="whitespace-nowrap">
        <LiveStatus live={term.isActive} offLabel="Hidden" />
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
                  label: 'Edit Term',
                  icon: <Pencil size={13} />,
                  onClick: onEdit,
                },
                {
                  key: 'toggle',
                  label: term.isActive ? 'Hide Term' : 'Activate Term',
                  icon: <Check size={13} />,
                  onClick: onToggle,
                },
                {
                  type: 'divider',
                },
                {
                  key: 'delete',
                  label: 'Delete Term',
                  danger: true,
                  icon: <Trash2 size={13} />,
                  onClick: onDelete,
                },
              ],
            }}
            trigger={['click']}
            placement="bottomRight"
          >
            <button className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-800 transition cursor-pointer">
              <MoreHorizontal size={14} />
            </button>
          </Dropdown>
        </div>
      </td>
    </tr>
  );
}

// ─── Glossary Term Details Drawer ──────────────────────────────────────────────
function GlossaryDetailsDrawer({
  term,
  onClose,
  onEdit,
}: {
  term: LearnGlossaryTerm | null;
  onClose: () => void;
  onEdit: (term: LearnGlossaryTerm) => void;
}) {
  return (
    <Drawer
      open={Boolean(term)}
      onClose={onClose}
      size={560}
      destroyOnClose
      className="dark:bg-gray-900"
      title={
        <div className="flex items-center justify-between w-full pr-4 text-gray-900 dark:text-white">
          <div className="flex items-center gap-2">
            <BookMarked size={18} className="text-[#961A1C]" />
            <h3 className="text-sm font-semibold">Glossary Term Details</h3>
          </div>
          {term && (
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${
                term.isActive
                  ? 'text-emerald-700 bg-emerald-50 dark:bg-emerald-900/30 dark:text-emerald-400'
                  : 'text-gray-600 bg-gray-100 dark:bg-gray-800 dark:text-gray-400'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  term.isActive ? 'bg-emerald-500' : 'bg-gray-400'
                }`}
              />
              {term.isActive ? 'Active' : 'Hidden'}
            </span>
          )}
        </div>
      }
    >
      {term && (
        <div className="flex flex-col h-full">
          <div className="flex-1 overflow-y-auto space-y-4 pr-1 [scrollbar-width:none]">
            {/* Term Title */}
            <div>
              <span className="text-[11px] font-semibold text-gray-400 dark:text-gray-500 font-mono">
                Financial Term
              </span>
              <h2 className="text-2xl font-light text-gray-900 dark:text-gray-50 leading-snug tracking-tight mt-0.5">
                {term.term}
              </h2>
            </div>

            {/* Meta Tags */}
            {term.createdAt && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-[11px] font-mono text-gray-400">
                  Added: {new Date(term.createdAt).toLocaleDateString()}
                </span>
              </div>
            )}

            {/* Definition Box */}
            <div className="space-y-1.5 pt-2 border-t border-gray-100 dark:border-gray-800">
              <span className="text-[11px] font-semibold text-gray-400 dark:text-gray-500 font-mono">
                Official Definition
              </span>
              <div className="p-4 bg-gray-50 dark:bg-gray-850 rounded-lg border border-gray-200 dark:border-gray-800 text-xs sm:text-sm text-gray-800 dark:text-gray-200 font-sans leading-relaxed whitespace-pre-wrap">
                {term.definition}
              </div>
            </div>
          </div>

          {/* Sticky Drawer Footer */}
          <div className="sticky bottom-0 bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800 pt-3 flex items-center justify-end gap-2">
            <button
              onClick={onClose}
              className="px-3 py-1.5 rounded-md border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition cursor-pointer"
            >
              Close
            </button>
            <button
              onClick={() => onEdit(term)}
              className="px-3.5 py-1.5 rounded-md bg-gray-950 hover:bg-gray-800 text-white text-xs font-semibold shadow-xs transition flex items-center gap-1.5 cursor-pointer"
            >
              <Pencil size={13} />
              <span>Edit Term</span>
            </button>
          </div>
        </div>
      )}
    </Drawer>
  );
}
