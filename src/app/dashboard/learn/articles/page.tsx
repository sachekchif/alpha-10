'use client';

import { RefreshCw, Plus, Layers, Eye, EyeOff, Search, AlertCircle, FileText, Loader2, Check, Trash2, Pencil, MoreHorizontal, FolderTree, Clock, Star } from 'lucide-react';
import { Hero } from '@/components/ui/Hero';
import { Pager } from '@/components/ui/Pager';
import { Tag, Pill, LiveStatus } from '@/components/ui/Record';
import React, { useState, useMemo } from 'react';
import { Drawer, Modal, Select, Switch, Dropdown } from 'antd';
import {  } from 'lucide-react';
import { RoleGuard } from '@/auth/components/RoleGuard';
import {
  useGetLearnArticlesQuery,
  useGetLearnArticleByIdQuery,
  useGetLearnTopicsQuery,
  useCreateLearnArticleMutation,
  useUpdateLearnArticleMutation,
  useDeleteLearnArticleMutation,
  LearnArticle,
  CreateLearnArticleRequest,
  LearnTopic,
} from '@/auth/services/adminApi';
import { useToast } from '@/auth/components/ToastContainer';
import { TableSkeletonRows, TableSkeletonCol } from '@/components/TableSkeleton';

function extractData<T>(res: unknown): T[] {
  if (!res || typeof res !== 'object') return [];
  const raw = 'data' in res ? res.data : res;
  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === 'object') {
    const items = 'items' in raw ? raw.items : undefined;
    if (Array.isArray(items)) return items;
    const nestedData = 'data' in raw ? raw.data : undefined;
    if (Array.isArray(nestedData)) return nestedData;
  }
  return [];
}

function getApiErrorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === 'object' && 'data' in error) {
    const data = error.data;
    if (data && typeof data === 'object') {
      const record = data as Record<string, unknown>;
      for (const key of ['statusMessage', 'message', 'title', 'detail']) {
        const value = record[key];
        if (typeof value === 'string') return value;
      }
    }
  }
  return fallback;
}

const emptyArticleForm = (): CreateLearnArticleRequest => ({
  code: '',
  topicCode: '',
  title: '',
  summary: '',
  body: '',
  keyTakeaway: '',
  level: 'Beginner',
  readMinutes: 3,
  mediaType: 'None',
  mediaUrl: '',
  nextArticleCode: '',
  displayOrder: 1,
  isActive: true,
});

const ARTICLE_SKELETON_COLS: TableSkeletonCol[] = [
  { type: 'avatar' },
  { type: 'badge' },
  { type: 'badge' },
  { type: 'badge' },
  { type: 'actions' },
];

export default function ArticlesManagementPage() {
  return (
    <RoleGuard allowedRoles={['SuperAdmin', 'Control']}>
      <ArticlesManagementContent />
    </RoleGuard>
  );
}

function ArticlesManagementContent() {
  const toast = useToast();

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [topicFilter, setTopicFilter] = useState<string>('All');
  const [levelFilter, setLevelFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Inactive'>('All');
  const [pageNumber, setPageNumber] = useState(1);
  const PAGE_SIZE = 20;

  // Drawer / Form state
  const [drawerMode, setDrawerMode] = useState<'create' | 'edit' | null>(null);
  const [selectedArticle, setSelectedArticle] = useState<LearnArticle | null>(null);
  const [form, setForm] = useState<CreateLearnArticleRequest>(emptyArticleForm());
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // View detail drawer state (stores article ID to call getLearnArticleById API)
  const [viewArticleId, setViewArticleId] = useState<string | null>(null);

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState<LearnArticle | null>(null);

  // RTK Query
  const { data: articlesData, isFetching, isError, error, refetch } = useGetLearnArticlesQuery();
  const { data: topicsData } = useGetLearnTopicsQuery();

  const [createArticle, { isLoading: isCreating }] = useCreateLearnArticleMutation();
  const [updateArticle, { isLoading: isUpdating }] = useUpdateLearnArticleMutation();
  const [deleteArticle, { isLoading: isDeleting }] = useDeleteLearnArticleMutation();

  const articles = useMemo(() => extractData<LearnArticle>(articlesData), [articlesData]);
  const topics = useMemo(() => extractData<LearnTopic>(topicsData), [topicsData]);

  const topicMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const t of topics) {
      if (t.code) map[t.code] = t.title || t.code;
    }
    return map;
  }, [topics]);

  const filteredArticles = useMemo(() => {
    return articles.filter((art) => {
      const matchSearch =
        !searchQuery ||
        art.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        art.code?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        art.summary?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchTopic = topicFilter === 'All' || art.topicCode === topicFilter;
      const matchLevel = levelFilter === 'All' || art.level === levelFilter;
      const matchStatus =
        statusFilter === 'All'
          ? true
          : statusFilter === 'Active'
          ? art.isActive === true
          : art.isActive === false;
      return matchSearch && matchTopic && matchLevel && matchStatus;
    });
  }, [articles, searchQuery, topicFilter, levelFilter, statusFilter]);


  const totalFilteredCount = filteredArticles.length;
  const paginatedArticles = useMemo(() => {
    const start = (pageNumber - 1) * PAGE_SIZE;
    return filteredArticles.slice(start, start + PAGE_SIZE);
  }, [filteredArticles, pageNumber, PAGE_SIZE]);

  // Handlers
  const handleOpenCreate = () => {
    const maxOrder = articles.reduce((max, a) => Math.max(max, a.displayOrder ?? 0), 0);
    setSelectedArticle(null);
    setForm({
      ...emptyArticleForm(),
      topicCode: topics[0]?.code || '',
      displayOrder: maxOrder + 1,
    });
    setFormErrors({});
    setDrawerMode('create');
  };

  const handleOpenEdit = (article: LearnArticle) => {
    setSelectedArticle(article);
    setForm({
      code: article.code || '',
      topicCode: article.topicCode || '',
      title: article.title || '',
      summary: article.summary || '',
      body: article.body || '',
      keyTakeaway: article.keyTakeaway || '',
      level: article.level || 'Beginner',
      readMinutes: article.readMinutes ?? 3,
      mediaType: 'None',
      mediaUrl: '',
      nextArticleCode: article.nextArticleCode || '',
      displayOrder: article.displayOrder ?? 1,
      isActive: article.isActive ?? true,
    });
    setFormErrors({});
    setDrawerMode('edit');
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!form.title.trim()) errors.title = 'Title is required';
    if (!form.topicCode) errors.topicCode = 'Please select a topic';
    if (!form.summary.trim()) errors.summary = 'Summary is required';
    if (!form.body.trim()) errors.body = 'Article content body is required';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    const generatedCode =
      form.code.trim() ||
      form.title
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');
    if (!generatedCode) {
      setFormErrors((previous) => ({ ...previous, code: 'Enter a code or use a title containing letters or numbers.' }));
      return;
    }

    try {
      const payload: CreateLearnArticleRequest = {
        ...form,
        code: generatedCode,
        mediaType: 'None',
        mediaUrl: '',
      };

      if (drawerMode === 'create') {
        await createArticle(payload).unwrap();
      } else if (drawerMode === 'edit' && selectedArticle) {
        await updateArticle({ id: selectedArticle.id, body: payload }).unwrap();
      }
      toast.success(`Article "${form.title}" saved successfully.`, 'Article Saved');
      setDrawerMode(null);
      refetch();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'An error occurred while saving article.'), 'Save Failed');
      refetch();
    }
  };

  const handleToggleActive = async (article: LearnArticle) => {
    try {
      await updateArticle({
        id: article.id,
        body: {
          code: article.code,
          topicCode: article.topicCode,
          title: article.title,
          summary: article.summary,
          body: article.body,
          keyTakeaway: article.keyTakeaway,
          level: article.level,
          readMinutes: article.readMinutes,
          mediaType: article.mediaType,
          mediaUrl: article.mediaUrl,
          nextArticleCode: article.nextArticleCode,
          displayOrder: article.displayOrder,
          isActive: !article.isActive,
        },
      }).unwrap();
      toast.success(
        `Article "${article.title}" is now ${!article.isActive ? 'Active' : 'Hidden'}.`,
        'Status Updated'
      );
      refetch();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to update article status.'), 'Update Error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteArticle(deleteTarget.id).unwrap();
      toast.success(`Article "${deleteTarget.title}" deleted successfully.`, 'Article Deleted');
      setDeleteTarget(null);
      refetch();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to delete article.'), 'Delete Error');
    }
  };

  return (
    <div className="space-y-4 pb-12 w-full font-sans">
      <Hero
        title="Articles Management"
        subtitle="Publish and manage reading material, editorial guides, and investor education articles"
        loading={isFetching && articles.length === 0}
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
            <Plus size={14} /> Add Article
          </button>
          </>
        }
        stats={[
          { label: 'Articles', value: articles.length, hint: 'Everything in the library', icon: <Layers size={18} /> },
          { label: 'Live in the app', value: articles.filter((x) => x.isActive).length, hint: 'Customers can see these now', icon: <Eye size={18} /> },
          { label: 'Hidden', value: articles.filter((x) => !x.isActive).length, hint: 'Drafts and switched-off articles', icon: <EyeOff size={18} /> },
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
              placeholder="Search article title, code or summary..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPageNumber(1);
              }}
              className="w-full pl-8 pr-3 py-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded text-xs text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#961A1C]"
            />
          </div>

          {/* Topic Filter */}
          <Select
            size="small"
            value={topicFilter}
            onChange={(val) => {
              setTopicFilter(val);
              setPageNumber(1);
            }}
            className="w-36 text-xs"
            options={[
              { value: 'All', label: 'All Topics' },
              ...topics.map((t) => ({ value: t.code, label: t.title })),
            ]}
          />

          {/* Level Filter */}
          <Select
            size="small"
            value={levelFilter}
            onChange={(val) => {
              setLevelFilter(val);
              setPageNumber(1);
            }}
            className="w-28 text-xs"
            options={[
              { value: 'All', label: 'All Levels' },
              { value: 'Beginner', label: 'Beginner' },
              { value: 'Intermediate', label: 'Intermediate' },
              { value: 'Advanced', label: 'Advanced' },
            ]}
          />

          {/* Status Filter */}
          <Select
            size="small"
            value={statusFilter}
            onChange={(val: 'All' | 'Active' | 'Inactive') => {
              setStatusFilter(val);
              setPageNumber(1);
            }}
            className="w-28 text-xs"
            options={[
              { value: 'All', label: 'All Statuses' },
              { value: 'Active', label: 'Active only' },
              { value: 'Inactive', label: 'Hidden only' },
            ]}
          />

          {/* Reset Filters */}
          {(searchQuery || topicFilter !== 'All' || levelFilter !== 'All' || statusFilter !== 'All') && (
            <button
              onClick={() => {
                setSearchQuery('');
                setTopicFilter('All');
                setLevelFilter('All');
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
                  Failed to load articles
                </h4>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {getApiErrorMessage(error, 'An error occurred while fetching article data.')}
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
                    <th>Article</th>
                    <th>Topic</th>
                    <th>Level</th>
                    <th>Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-800 font-sans">
                  {isFetching ? (
                    <TableSkeletonRows rows={7} columns={ARTICLE_SKELETON_COLS} />
                  ) : filteredArticles.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center">
                        <FileText className="mx-auto text-gray-300 dark:text-gray-600 mb-2" size={36} />
                        <h4 className="text-sm font-semibold text-gray-900 dark:text-white">No articles found</h4>
                        <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
                          {searchQuery || topicFilter !== 'All' || levelFilter !== 'All' || statusFilter !== 'All'
                            ? 'No articles match your current filter settings.'
                            : 'No articles are published yet. Click "+ Add Article" to publish your first piece.'}
                        </p>
                      </td>
                    </tr>
                  ) : (
                    paginatedArticles.map((art) => (
                      <ArticleRow
                        key={art.id}
                        art={art}
                        topicName={topicMap[art.topicCode] || art.topicCode}
                        onView={() => setViewArticleId(art.id)}
                        onEdit={() => handleOpenEdit(art)}
                        onDelete={() => setDeleteTarget(art)}
                        onToggle={() => handleToggleActive(art)}
                      />
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {!isFetching && !isError && filteredArticles.length > 0 && (
          <Pager page={pageNumber} pageSize={PAGE_SIZE} total={totalFilteredCount} onChange={setPageNumber} />
        )}
      </div>

      {/* ── Create / Edit Drawer ──────────────────────────────────────────── */}
      <Drawer
        open={Boolean(drawerMode)}
        onClose={() => {
          setDrawerMode(null);
        }}
        size={560}
        destroyOnClose
        maskClosable={false}
        className="dark:bg-gray-900"
        title={
          <div className="flex items-center gap-2 text-gray-900 dark:text-white">
            <FileText size={18} className="text-[#961A1C]" />
            <h3 className="text-sm font-semibold">
              {drawerMode === 'create' ? 'Add New Article' : 'Edit Article'}
            </h3>
          </div>
        }
      >
        <form onSubmit={handleSubmit} className="flex flex-col h-full">
          <div className="flex-1 overflow-y-auto space-y-4 [scrollbar-width:none]">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Article Title *
              </label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Navigating Inflation and Fixed Income Rates"
                className={`w-full px-3 py-2 bg-white dark:bg-gray-800 border rounded-md text-xs text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#961A1C] ${
                  formErrors.title ? 'border-red-500' : 'border-gray-200 dark:border-gray-700'
                }`}
              />
              {formErrors.title && <p className="text-xs text-red-500 mt-1">{formErrors.title}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Parent Topic *
              </label>
              <Select
                value={form.topicCode || undefined}
                onChange={(val) => setForm({ ...form, topicCode: val })}
                placeholder="Select Topic"
                className="w-full text-xs"
                options={topics.map((t) => ({ value: t.code, label: t.title }))}
              />
              {formErrors.topicCode && (
                <p className="text-xs text-red-500 mt-1">{formErrors.topicCode}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Summary *
              </label>
              <textarea
                rows={2}
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
                placeholder="Short summary preview for investor feeds..."
                className={`w-full px-3 py-2 bg-white dark:bg-gray-800 border rounded-md text-xs text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#961A1C] ${
                  formErrors.summary ? 'border-red-500' : 'border-gray-200 dark:border-gray-700'
                }`}
              />
              {formErrors.summary && <p className="text-xs text-red-500 mt-1">{formErrors.summary}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Article Body Content (Markdown Supported) *
              </label>
              <textarea
                rows={7}
                value={form.body}
                onChange={(e) => setForm({ ...form, body: e.target.value })}
                placeholder="Full article content formatted in markdown or plain text..."
                className={`w-full px-3 py-2 bg-white dark:bg-gray-800 border rounded-md text-xs font-mono text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#961A1C] ${
                  formErrors.body ? 'border-red-500' : 'border-gray-200 dark:border-gray-700'
                }`}
              />
              {formErrors.body && <p className="text-xs text-red-500 mt-1">{formErrors.body}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Key Takeaway
              </label>
              <input
                type="text"
                value={form.keyTakeaway}
                onChange={(e) => setForm({ ...form, keyTakeaway: e.target.value })}
                placeholder="One-sentence key takeaway callout"
                className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md text-xs text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#961A1C]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Target Level
                </label>
                <Select
                  value={form.level || 'Beginner'}
                  onChange={(val) => setForm({ ...form, level: val })}
                  className="w-full text-xs"
                  options={[
                    { value: 'Beginner', label: 'Beginner' },
                    { value: 'Intermediate', label: 'Intermediate' },
                    { value: 'Advanced', label: 'Advanced' },
                  ]}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Read Minutes
                </label>
                <input
                  type="number"
                  min={1}
                  value={form.readMinutes}
                  onChange={(e) =>
                    setForm({ ...form, readMinutes: parseInt(e.target.value) || 3 })
                  }
                  className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md text-xs font-mono text-gray-900 dark:text-white"
                />
              </div>
            </div>

            <div className="p-3 rounded-md bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-800/40">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-emerald-800 dark:text-emerald-400 block">
                    Active Status
                  </span>
                  <p className="text-[11px] text-gray-600 dark:text-gray-300 mt-0.5">
                    Make this article visible to retail app readers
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
              <span>{drawerMode === 'create' ? 'Publish Article' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </Drawer>

      {/* ── Article Details Drawer (Calls GET /admin/learn/articles/{id}) ─── */}
      <ArticleDetailsDrawer
        articleId={viewArticleId}
        initialArticle={articles.find((a) => a.id === viewArticleId)}
        onClose={() => setViewArticleId(null)}
        onEdit={(art) => {
          setViewArticleId(null);
          handleOpenEdit(art);
        }}
        topicMap={topicMap}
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
          <h3 className="text-sm font-bold text-gray-900 dark:text-white">Delete Article</h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Are you sure you want to delete{' '}
            <strong className="text-gray-800 dark:text-gray-200">&quot;{deleteTarget?.title}&quot;</strong>?
            This will permanently remove it from the investor curriculum.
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

function ArticleRow({
  art,
  topicName,
  onView,
  onEdit,
  onDelete,
  onToggle,
}: {
  art: LearnArticle;
  topicName: string;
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
              {art.title}
            </button>
            {art.summary && <p className="mt-0.5 max-w-[240px] truncate text-[13px] text-gray-500">{art.summary}</p>}
          </div>
        </div>
      </td>
      <td className="whitespace-nowrap">
        <Tag>{topicName}</Tag>
      </td>
      <td className="whitespace-nowrap">
        <Pill tone={art.level === 'Beginner' ? 'good' : art.level === 'Intermediate' ? 'warn' : 'bad'}>{art.level}</Pill>
        <div className="mt-1 text-xs text-gray-500">{art.readMinutes} min read</div>
      </td>
      <td className="whitespace-nowrap">
        <LiveStatus live={art.isActive} offLabel="Hidden" />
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
                  label: 'Edit Article',
                  icon: <Pencil size={13} />,
                  onClick: onEdit,
                },
                {
                  key: 'toggle',
                  label: art.isActive ? 'Hide Article' : 'Publish Article',
                  icon: <Check size={13} />,
                  onClick: onToggle,
                },
                {
                  type: 'divider',
                },
                {
                  key: 'delete',
                  label: 'Delete Article',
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

// ─── Article Details Drawer (Calls GET /admin/learn/articles/{id}) ──────────────
function ArticleDetailsDrawer({
  articleId,
  initialArticle,
  onClose,
  onEdit,
  topicMap,
}: {
  articleId: string | null;
  initialArticle?: LearnArticle;
  onClose: () => void;
  onEdit: (art: LearnArticle) => void;
  topicMap: Record<string, string>;
}) {
  const {
    data,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetLearnArticleByIdQuery(articleId!, { skip: !articleId });

  const raw = data?.data !== undefined ? data.data : data;
  const article = (raw as LearnArticle | undefined) || initialArticle;

  return (
    <Drawer
      open={Boolean(articleId)}
      onClose={onClose}
      size={580}
      destroyOnClose
      className="dark:bg-gray-900"
      title={
        <div className="flex items-center justify-between w-full pr-4 text-gray-900 dark:text-white">
          <div className="flex items-center gap-2">
            <FileText size={18} className="text-[#961A1C]" />
            <h3 className="text-sm font-semibold">Article Details</h3>
            {isFetching && (
              <span className="inline-flex items-center gap-1 text-[11px] text-[#961A1C] font-normal font-mono ml-2">
                <Loader2 size={12} className="animate-spin" />
                <span>Syncing API...</span>
              </span>
            )}
          </div>
          {article && (
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${
                article.isActive
                  ? 'text-emerald-700 bg-emerald-50 dark:bg-emerald-900/30 dark:text-emerald-400'
                  : 'text-gray-600 bg-gray-100 dark:bg-gray-800 dark:text-gray-400'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  article.isActive ? 'bg-emerald-500' : 'bg-gray-400'
                }`}
              />
              {article.isActive ? 'Active' : 'Hidden'}
            </span>
          )}
        </div>
      }
    >
      {isFetching && !article ? (
        <div className="flex flex-col items-center justify-center py-24 gap-3">
          <Loader2 size={32} className="animate-spin text-[#961A1C]" />
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
            Loading article details…
          </p>
        </div>
      ) : isError && !article ? (
        <div className="flex flex-col items-center justify-center py-16 px-6 gap-3 text-center">
          <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/40 flex items-center justify-center">
            <AlertCircle size={20} className="text-[#961A1C]" />
          </div>
          <h4 className="text-sm font-bold text-gray-900 dark:text-white">
            Failed to load article details
          </h4>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {getApiErrorMessage(error, 'An error occurred while fetching the article record from the API.')}
          </p>
          <button
            onClick={() => refetch()}
            className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-gray-950 hover:bg-gray-800 text-white rounded-md text-xs font-semibold shadow-2xs transition cursor-pointer"
          >
            <span>Retry Fetch</span>
          </button>
        </div>
      ) : article ? (
        <div className="flex flex-col h-full">
          {isError && (
            <div className="mb-3 p-2.5 rounded-md bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-300 flex items-center justify-between">
              <span>Could not refresh from live API. Showing cached article details.</span>
              <button
                onClick={() => refetch()}
                className="underline font-semibold ml-2 hover:text-amber-900 cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}
          <div className="flex-1 overflow-y-auto space-y-4 pr-1 [scrollbar-width:none]">
            {/* 1. Topic (Bigger) */}
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 px-3 py-1 rounded-md">
                <FolderTree size={14} />
                {topicMap[article.topicCode] || article.topicCode}
              </span>
            </div>

            {/* 2. Title (Bigger but in lighter font weight) */}
            <h2 className="text-2xl font-light text-gray-900 dark:text-gray-50 leading-snug tracking-tight">
              {article.title}
            </h2>

            {/* 3. Summary */}
            {article.summary && (
              <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed font-sans">
                {article.summary}
              </p>
            )}

            {/* 4. How long it takes to read */}
            <div className="flex items-center gap-2 text-xs font-mono text-gray-500 dark:text-gray-400">
              <span className="inline-flex items-center gap-1">
                <Clock size={13} className="text-gray-400" />
                {article.readMinutes} min read
              </span>
            </div>

            {/* 5. Level */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">Level:</span>
              <span
                className={`inline-block px-2.5 py-0.5 rounded text-[11px] font-mono font-semibold ${
                  article.level === 'Beginner'
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                    : article.level === 'Intermediate'
                    ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200 dark:border-amber-800'
                    : 'bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-400 border border-purple-200 dark:border-purple-800'
                }`}
              >
                {article.level}
              </span>
            </div>

            {/* 6. Full Article Content */}
            <div className="space-y-1.5 pt-1 border-t border-gray-100 dark:border-gray-800">
              <span className="text-[11px] font-semibold text-gray-400 dark:text-gray-500 font-mono">
                Full Article Content
              </span>
              <div className="p-4 bg-gray-50 dark:bg-gray-850 rounded-lg border border-gray-200 dark:border-gray-800 text-xs sm:text-sm text-gray-800 dark:text-gray-200 font-sans leading-relaxed whitespace-pre-wrap">
                {article.body}
              </div>
            </div>

            {/* 7. Key Takeaway with Gold Star */}
            {article.keyTakeaway && (
              <div className="p-4 rounded-lg bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/40 shadow-xs space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
                  <Star size={16} className="text-amber-500 fill-amber-400 shrink-0" />
                  <span className="uppercase tracking-wider font-mono">Key Takeaway</span>
                </div>
                <p className="text-xs sm:text-sm text-gray-800 dark:text-gray-200 font-medium leading-relaxed pl-6">
                  {article.keyTakeaway}
                </p>
              </div>
            )}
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
              onClick={() => onEdit(article)}
              className="px-3.5 py-1.5 rounded-md bg-gray-950 hover:bg-gray-800 text-white text-xs font-semibold shadow-xs transition flex items-center gap-1.5 cursor-pointer"
            >
              <Pencil size={13} />
              <span>Edit Article</span>
            </button>
          </div>
        </div>
      ) : null}
    </Drawer>
  );
}
