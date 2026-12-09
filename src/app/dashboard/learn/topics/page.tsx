'use client';

import { RefreshCw, Plus, Layers, Eye, EyeOff, Search, LayoutGrid, List, AlertCircle, FolderTree, Loader2, Check, Trash2, Pencil, MoreHorizontal } from 'lucide-react';
import { Hero } from '@/components/ui/Hero';
import { Pager } from '@/components/ui/Pager';
import { Tile, LiveStatus } from '@/components/ui/Record';
import type { ApiFailure } from '@/lib/apiError';
import React, { useState, useMemo } from 'react';
import { Drawer, Modal, Select, Switch, Dropdown } from 'antd';
import {  } from 'lucide-react';
import { RoleGuard } from '@/auth/components/RoleGuard';
import {
  useGetLearnTopicsQuery,
  useCreateLearnTopicMutation,
  useUpdateLearnTopicMutation,
  useDeleteLearnTopicMutation,
  LearnTopic,
  CreateLearnTopicRequest,
} from '@/auth/services/adminApi';
import { useToast } from '@/auth/components/ToastContainer';
import { TableSkeletonRows, TableSkeletonCol } from '@/components/TableSkeleton';

function extractTopics(data: unknown): LearnTopic[] {
  if (!data) return [];
  const outer = data as { data?: unknown };
  const raw = (outer.data !== undefined ? outer.data : data) as Record<string, unknown> | unknown[];
  if (Array.isArray(raw)) return raw as LearnTopic[];
  if (Array.isArray(raw?.items)) return raw.items as LearnTopic[];
  if (Array.isArray(raw?.data)) return raw.data as LearnTopic[];
  return [];
}

const emptyTopicForm = (): CreateLearnTopicRequest => ({
  code: '',
  title: '',
  description: '',
  displayOrder: 1,
  isActive: true,
});

const TOPICS_SKELETON_COLS: TableSkeletonCol[] = [
  { type: 'avatar' },
  { type: 'badge' },
  { type: 'actions' },
];

export default function TopicsManagementPage() {
  return (
    <RoleGuard allowedRoles={['SuperAdmin', 'Control']}>
      <TopicsManagementContent />
    </RoleGuard>
  );
}

function TopicsManagementContent() {
  const toast = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Inactive'>('All');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [pageNumber, setPageNumber] = useState(1);
  const PAGE_SIZE = 12;

  // Drawer / Form state
  const [drawerMode, setDrawerMode] = useState<'create' | 'edit' | null>(null);
  const [selectedTopic, setSelectedTopic] = useState<LearnTopic | null>(null);
  const [form, setForm] = useState<CreateLearnTopicRequest>(emptyTopicForm());
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // View details drawer state
  const [viewTopic, setViewTopic] = useState<LearnTopic | null>(null);

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState<LearnTopic | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // RTK Query
  const { data, isFetching, isError, error, refetch } = useGetLearnTopicsQuery();
  const [createTopic, { isLoading: isCreating }] = useCreateLearnTopicMutation();
  const [updateTopic, { isLoading: isUpdating }] = useUpdateLearnTopicMutation();
  const [deleteTopic, { isLoading: isDeleting }] = useDeleteLearnTopicMutation();

  const topics = useMemo(() => extractTopics(data), [data]);

  const filteredTopics = useMemo(() => {
    return topics.filter((t) => {
      const matchSearch =
        !searchQuery ||
        t.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.code?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.description?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchStatus =
        statusFilter === 'All'
          ? true
          : statusFilter === 'Active'
          ? t.isActive === true
          : t.isActive === false;
      return matchSearch && matchStatus;
    });
  }, [topics, searchQuery, statusFilter]);

  const totalCount = filteredTopics.length;
  const paginatedTopics = useMemo(() => {
    const start = (pageNumber - 1) * PAGE_SIZE;
    return filteredTopics.slice(start, start + PAGE_SIZE);
  }, [filteredTopics, pageNumber, PAGE_SIZE]);

  // Handlers
  const handleOpenCreate = () => {
    const maxOrder = topics.reduce((max, t) => Math.max(max, t.displayOrder ?? 0), 0);
    setSelectedTopic(null);
    setForm({
      code: '',
      title: '',
      description: '',
      displayOrder: maxOrder + 1,
      isActive: true,
    });
    setFormErrors({});
    setDrawerMode('create');
  };

  const handleOpenEdit = (topic: LearnTopic) => {
    setSelectedTopic(topic);
    setForm({
      code: topic.code || '',
      title: topic.title || '',
      description: topic.description || '',
      displayOrder: topic.displayOrder ?? 1,
      isActive: topic.isActive ?? true,
    });
    setFormErrors({});
    setDrawerMode('edit');
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!form.title.trim()) errors.title = 'Title is required';
    if (!form.code.trim()) errors.code = 'Topic code/slug is required';
    else if (!/^[a-zA-Z0-9_-]+$/.test(form.code.trim())) {
      errors.code = 'Code can only contain letters, numbers, hyphens and underscores';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      if (drawerMode === 'create') {
        await createTopic(form).unwrap();
        toast.success(`Topic "${form.title}" created successfully.`, 'Topic Created');
      } else if (drawerMode === 'edit' && selectedTopic) {
        await updateTopic({ id: selectedTopic.id, body: form }).unwrap();
        toast.success(`Topic "${form.title}" updated successfully.`, 'Topic Updated');
      }
      setDrawerMode(null);
      refetch();
    } catch (caught: unknown) {
      const err = caught as ApiFailure;
      const msg = err?.data?.statusMessage || err?.data?.message || err?.data?.title || 'An error occurred while saving topic.';
      toast.error(msg, 'Save Failed');
    }
  };

  const handleToggleActive = async (topic: LearnTopic) => {
    try {
      await updateTopic({
        id: topic.id,
        body: {
          code: topic.code,
          title: topic.title,
          description: topic.description,
          displayOrder: topic.displayOrder,
          isActive: !topic.isActive,
        },
      }).unwrap();
      toast.success(
        `Topic "${topic.title}" is now ${!topic.isActive ? 'Active' : 'Hidden'}.`,
        'Status Updated'
      );
      refetch();
    } catch (caught: unknown) {
      const err = caught as ApiFailure;
      toast.error('Failed to update topic status.', 'Update Error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleteError(null);
    try {
      await deleteTopic(deleteTarget.id).unwrap();
      toast.success(`Topic "${deleteTarget.title}" deleted successfully.`, 'Topic Deleted');
      setDeleteTarget(null);
      refetch();
    } catch (caught: unknown) {
      const err = caught as ApiFailure;
      const msg =
        err?.data?.statusMessage ||
        err?.data?.message ||
        err?.data?.title ||
        'Cannot delete topic. It may still contain articles or associated resources.';
      setDeleteError(msg);
      toast.error(msg, 'Deletion Failed');
    }
  };

  return (
    <div className="space-y-4 pb-12 w-full font-sans">
      <Hero
        title="Topics Management"
        subtitle="Organize educational content into structured categories and filtering taxonomies"
        loading={isFetching && topics.length === 0}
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
            <Plus size={14} /> Add Topic
          </button>
          </>
        }
        stats={[
          { label: 'Topics', value: topics.length, hint: 'Everything in the library', icon: <Layers size={18} /> },
          { label: 'Live in the app', value: topics.filter((x) => x.isActive).length, hint: 'Customers can see these now', icon: <Eye size={18} /> },
          { label: 'Hidden', value: topics.filter((x) => !x.isActive).length, hint: 'Drafts and switched-off topics', icon: <EyeOff size={18} /> },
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
              placeholder="Search topic title, code or slug..."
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
              className="text-[11px] text-gray-500 hover:text-[#961A1C] underline font-medium cursor-pointer"
            >
              Reset filters
            </button>
          )}

          {/* View Mode Toggle (Cards default) */}
          <div className="flex items-center rounded border border-gray-200 dark:border-gray-700 p-0.5 bg-gray-100/80 dark:bg-gray-800 ml-auto">
            <button
              onClick={() => setViewMode('cards')}
              className={`px-2 py-1 rounded text-xs transition flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-white dark:bg-gray-900 text-[#961A1C] shadow-2xs font-semibold'
                  : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'
              }`}
              title="Cards view"
            >
              <LayoutGrid size={13} />
              <span className="text-[11px]">Cards</span>
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`px-2 py-1 rounded text-xs transition flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-gray-900 text-[#961A1C] shadow-2xs font-semibold'
                  : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'
              }`}
              title="Table view"
            >
              <List size={13} />
              <span className="text-[11px]">Table</span>
            </button>
          </div>
        </div>

        {/* Content Area: Cards View or Table View */}
        <div className="min-h-[300px]">
          {isError ? (
            <div className="flex flex-col items-center justify-center py-16 px-6 gap-3 text-center">
              <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/40 flex items-center justify-center">
                <AlertCircle size={20} className="text-[#961A1C]" />
              </div>
              <div className="max-w-md">
                <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                  Failed to load topics
                </h4>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {(error as ApiFailure | undefined)?.data?.statusMessage ||
                    'An error occurred while fetching topic taxonomy records.'}
                </p>
              </div>
              <button
                onClick={() => refetch()}
                className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-gray-950 hover:bg-gray-800 text-white rounded-md text-xs font-semibold shadow-2xs transition cursor-pointer"
              >
                <span>Retry Fetch</span>
              </button>
            </div>
          ) : viewMode === 'cards' ? (
            /* ── Cards Grid View ────────────────────────────────────────────── */
            <div className="p-3.5">
              {isFetching ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-44 rounded-lg bg-gray-50 dark:bg-gray-800/40 border border-gray-200 dark:border-gray-800 animate-pulse p-4 flex flex-col justify-between"
                    >
                      <div className="space-y-2.5">
                        <div className="w-24 h-4 bg-gray-200 dark:bg-gray-700 rounded" />
                        <div className="w-48 h-5 bg-gray-200 dark:bg-gray-700 rounded" />
                        <div className="w-full h-8 bg-gray-100 dark:bg-gray-750 rounded" />
                      </div>
                      <div className="w-full h-7 bg-gray-200 dark:bg-gray-700 rounded mt-4" />
                    </div>
                  ))}
                </div>
              ) : filteredTopics.length === 0 ? (
                <div className="py-16 text-center">
                  <FolderTree className="mx-auto text-gray-300 dark:text-gray-600 mb-2" size={36} />
                  <h4 className="text-sm font-semibold text-gray-900 dark:text-white">No topics found</h4>
                  <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
                    {searchQuery || statusFilter !== 'All'
                      ? 'No topics match your current filter settings.'
                      : 'No topics are created yet. Click "+ Add Topic" to create your first category.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {paginatedTopics.map((topic) => (
                    <TopicCard
                      key={topic.id}
                      topic={topic}
                      onView={() => setViewTopic(topic)}
                      onEdit={() => handleOpenEdit(topic)}
                      onDelete={() => setDeleteTarget(topic)}
                      onToggle={() => handleToggleActive(topic)}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* ── Table View ─────────────────────────────────────────────────── */
            <div className="overflow-x-auto">
              <table className="platform-table w-full text-left text-xs border-collapse">
                <thead>
                  <tr>
                    <th>Topic</th>
                    <th>Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-800 font-sans">
                  {isFetching ? (
                    <TableSkeletonRows rows={7} columns={TOPICS_SKELETON_COLS} />
                  ) : filteredTopics.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="p-8 text-center">
                        <FolderTree className="mx-auto text-gray-300 dark:text-gray-600 mb-2" size={36} />
                        <h4 className="text-sm font-semibold text-gray-900 dark:text-white">No topics found</h4>
                        <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
                          {searchQuery || statusFilter !== 'All'
                            ? 'No topics match your current filter settings.'
                            : 'No topics are created yet. Click "+ Add Topic" to create your first category.'}
                        </p>
                      </td>
                    </tr>
                  ) : (
                    paginatedTopics.map((topic) => (
                      <TopicRow
                        key={topic.id}
                        topic={topic}
                        onView={() => setViewTopic(topic)}
                        onEdit={() => handleOpenEdit(topic)}
                        onDelete={() => setDeleteTarget(topic)}
                        onToggle={() => handleToggleActive(topic)}
                      />
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {!isFetching && !isError && filteredTopics.length > 0 && (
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
            <FolderTree size={18} className="text-[#961A1C]" />
            <h3 className="text-sm font-semibold">
              {drawerMode === 'create' ? 'Add New Topic' : 'Edit Topic'}
            </h3>
          </div>
        }
      >
        <form onSubmit={handleSubmit} className="flex flex-col h-full">
          <div className="flex-1 overflow-y-auto space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Topic Title *
              </label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Mutual Funds & Collective Schemes"
                className={`w-full px-3 py-2 bg-white dark:bg-gray-800 border rounded-md text-xs text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#961A1C] ${
                  formErrors.title ? 'border-red-500' : 'border-gray-200 dark:border-gray-700'
                }`}
              />
              {formErrors.title && <p className="text-xs text-red-500 mt-1">{formErrors.title}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Topic Code / Slug *
              </label>
              <input
                type="text"
                value={form.code}
                onChange={(e) =>
                  setForm({
                    ...form,
                    code: e.target.value.toLowerCase().replace(/\s+/g, '_'),
                  })
                }
                placeholder="e.g. mutual_funds"
                className={`w-full px-3 py-2 bg-white dark:bg-gray-800 border rounded-md text-xs font-mono text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#961A1C] ${
                  formErrors.code ? 'border-red-500' : 'border-gray-200 dark:border-gray-700'
                }`}
              />
              {formErrors.code && <p className="text-xs text-red-500 mt-1">{formErrors.code}</p>}
              <p className="text-[10px] text-gray-400 mt-1">
                Unique identifier used as filtering tag in retail apps.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Description
              </label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Short summary of what this topic covers..."
                className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md text-xs text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#961A1C]"
              />
            </div>

            <div className="p-3 rounded-md bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-800/40">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-emerald-800 dark:text-emerald-400 block">
                    Active Status
                  </span>
                  <p className="text-[11px] text-gray-600 dark:text-gray-300 mt-0.5">
                    Make this topic available for investor navigation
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
              <span>{drawerMode === 'create' ? 'Create Topic' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </Drawer>

      {/* ── Topic Details Drawer ─────────────────────────────────────────── */}
      <TopicDetailsDrawer
        topic={viewTopic}
        onClose={() => setViewTopic(null)}
        onEdit={(t) => {
          setViewTopic(null);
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
          <h3 className="text-sm font-bold text-gray-900 dark:text-white">Delete Topic</h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Are you sure you want to delete{' '}
            <strong className="text-gray-800 dark:text-gray-200">&ldquo;{deleteTarget?.title}&rdquo;</strong>?
            This action cannot be undone.
          </p>
          {deleteError && (
            <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 p-2 rounded mt-2 border border-red-200 dark:border-red-900/40">
              {deleteError}
            </p>
          )}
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

function TopicRow({
  topic,
  onView,
  onEdit,
  onDelete,
  onToggle,
}: {
  topic: LearnTopic;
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
              {topic.title}
            </button>
            {topic.description && <p className="mt-0.5 max-w-[240px] truncate text-[13px] text-gray-500">{topic.description}</p>}
          </div>
        </div>
      </td>
      <td className="whitespace-nowrap">
        <LiveStatus live={topic.isActive} offLabel="Hidden" />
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
                  label: 'Edit Topic',
                  icon: <Pencil size={13} />,
                  onClick: onEdit,
                },
                {
                  key: 'toggle',
                  label: topic.isActive ? 'Hide Topic' : 'Activate Topic',
                  icon: <Check size={13} />,
                  onClick: onToggle,
                },
                {
                  type: 'divider',
                },
                {
                  key: 'delete',
                  label: 'Delete Topic',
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

// ─── Topic Card Component (Used for Cards View) ───────────────────────────────
function TopicCard({
  topic,
  onView,
  onEdit,
  onDelete,
  onToggle,
}: {
  topic: LearnTopic;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onToggle: () => void;
}) {
  return (
    <div
      className="group flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 transition-transform hover:-translate-y-0.5 dark:border-gray-800 dark:bg-gray-900"
    >
      <div>
        {/* Header: Icon, Slug, Status, Actions */}
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <Tile>
            <FolderTree size={20} />
          </Tile>
          <div className="flex items-center gap-1.5 shrink-0">
            <LiveStatus live={topic.isActive} />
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
                    label: 'Edit Topic',
                    icon: <Pencil size={13} />,
                    onClick: onEdit,
                  },
                  {
                    key: 'toggle',
                    label: topic.isActive ? 'Hide Topic' : 'Activate Topic',
                    icon: <Check size={13} />,
                    onClick: onToggle,
                  },
                  { type: 'divider' },
                  {
                    key: 'delete',
                    label: 'Delete Topic',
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
        </div>

        {/* Title */}
        <h3
          onClick={onView}
          className="text-base font-bold text-gray-950 dark:text-white hover:text-[#961A1C] dark:hover:text-[#e05557] transition-colors cursor-pointer line-clamp-1 mb-1.5"
          title={topic.title}
        >
          {topic.title}
        </h3>

        {/* Description */}
        <p className="text-[13px] text-gray-600 dark:text-gray-400 leading-relaxed line-clamp-2 min-h-[32px]">
          {topic.description || 'No descriptive summary configured for this topic category.'}
        </p>
      </div>

      {/* Footer / Actions */}
      <div className="pt-3 mt-3 border-t border-gray-100 dark:border-gray-800/80 flex items-center justify-end text-xs">
        <div className="flex items-center gap-1.5">
          <button
            onClick={onView}
            className="btn-ink btn-ink--sm"
          >
            Details
          </button>
          <button
            onClick={onEdit}
            className="p-1 text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 rounded transition cursor-pointer"
            title="Edit Topic"
          >
            <Pencil size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Topic Details Drawer (Cards Layout) ──────────────────────────────────────
function TopicDetailsDrawer({
  topic,
  onClose,
  onEdit,
}: {
  topic: LearnTopic | null;
  onClose: () => void;
  onEdit: (topic: LearnTopic) => void;
}) {
  return (
    <Drawer
      open={Boolean(topic)}
      onClose={onClose}
      size={560}
      destroyOnClose
      className="dark:bg-gray-900"
      title={
        <div className="flex items-center justify-between w-full pr-4 text-gray-900 dark:text-white">
          <div className="flex items-center gap-2">
            <FolderTree size={18} className="text-[#961A1C]" />
            <h3 className="text-sm font-semibold">Topic Details</h3>
          </div>
          {topic && (
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${
                topic.isActive
                  ? 'text-emerald-700 bg-emerald-50 dark:bg-emerald-900/30 dark:text-emerald-400'
                  : 'text-gray-600 bg-gray-100 dark:bg-gray-800 dark:text-gray-400'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  topic.isActive ? 'bg-emerald-500' : 'bg-gray-400'
                }`}
              />
              {topic.isActive ? 'Active' : 'Hidden'}
            </span>
          )}
        </div>
      }
    >
      {topic && (
        <div className="flex flex-col h-full">
          <div className="flex-1 overflow-y-auto space-y-4 pr-1 [scrollbar-width:none]">
            {/* Card 1: Primary Overview Card */}
            <div className="p-4 rounded-lg bg-white dark:bg-gray-850 border border-gray-200 dark:border-gray-800 shadow-xs space-y-2">
              <span className="text-[11px] font-semibold text-gray-400 dark:text-gray-500 font-mono">
                Topic Taxonomy
              </span>
              <h2 className="text-2xl font-light text-gray-900 dark:text-gray-50 leading-snug tracking-tight">
                {topic.title}
              </h2>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="font-mono text-xs text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 px-2.5 py-0.5 rounded border border-gray-200 dark:border-gray-700">
                  Slug: {topic.code}
                </span>
              </div>
            </div>

            {/* Card 2: Description Card */}
            <div className="p-4 rounded-lg bg-gray-50 dark:bg-gray-850/60 border border-gray-200 dark:border-gray-800 space-y-1.5">
              <span className="text-[11px] font-semibold text-gray-400 dark:text-gray-500 font-mono">
                Curriculum Description
              </span>
              <p className="text-xs sm:text-sm text-gray-800 dark:text-gray-200 font-sans leading-relaxed">
                {topic.description || 'No description provided for this topic.'}
              </p>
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
              onClick={() => onEdit(topic)}
              className="px-3.5 py-1.5 rounded-md bg-gray-950 hover:bg-gray-800 text-white text-xs font-semibold shadow-xs transition flex items-center gap-1.5 cursor-pointer"
            >
              <Pencil size={13} />
              <span>Edit Topic</span>
            </button>
          </div>
        </div>
      )}
    </Drawer>
  );
}
