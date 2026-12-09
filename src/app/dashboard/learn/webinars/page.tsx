'use client';

import { RefreshCw, Plus, Layers, Eye, EyeOff, Search, LayoutGrid, List, AlertCircle, Video, Upload, Loader2, Check, Clock, Play, ExternalLink, Trash2, Pencil, MoreHorizontal } from 'lucide-react';
import { Hero } from '@/components/ui/Hero';
import { Pager } from '@/components/ui/Pager';
import { LiveStatus } from '@/components/ui/Record';
import React, { useState, useMemo } from 'react';
import { Drawer, Modal, Select, Switch, Dropdown } from 'antd';
import {  } from 'lucide-react';
import { RoleGuard } from '@/auth/components/RoleGuard';
import {
  useGetLearnWebinarsQuery,
  useCreateLearnWebinarMutation,
  useUpdateLearnWebinarMutation,
  useDeleteLearnWebinarMutation,
  useUploadAdminFileMutation,
  LearnWebinar,
  CreateLearnWebinarRequest,
} from '@/auth/services/adminApi';
import { useToast } from '@/auth/components/ToastContainer';
import { TableSkeletonRows, TableSkeletonCol } from '@/components/TableSkeleton';

function extractWebinars(data: unknown): LearnWebinar[] {
  if (!data || typeof data !== 'object') return [];
  const raw = 'data' in data ? data.data : data;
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

const emptyWebinarForm = (): CreateLearnWebinarRequest => ({
  code: '',
  title: '',
  durationMinutes: 45,
  videoUrl: '',
  displayOrder: 1,
  isActive: true,
});

const WEBINAR_SKELETON_COLS: TableSkeletonCol[] = [
  { type: 'avatar' },
  { type: 'badge' },
  { type: 'badge' },
  { type: 'actions' },
];

export default function WebinarsManagementPage() {
  return (
    <RoleGuard allowedRoles={['SuperAdmin', 'Control']}>
      <WebinarsManagementContent />
    </RoleGuard>
  );
}

function WebinarsManagementContent() {
  const toast = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Inactive'>('All');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [pageNumber, setPageNumber] = useState(1);
  const PAGE_SIZE = 12;

  // Drawer / Form state
  const [drawerMode, setDrawerMode] = useState<'create' | 'edit' | null>(null);
  const [selectedWebinar, setSelectedWebinar] = useState<LearnWebinar | null>(null);
  const [form, setForm] = useState<CreateLearnWebinarRequest>(emptyWebinarForm());
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // View details drawer state
  const [viewWebinar, setViewWebinar] = useState<LearnWebinar | null>(null);

  // Video preview modal
  const [previewWebinar, setPreviewWebinar] = useState<LearnWebinar | null>(null);

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState<LearnWebinar | null>(null);

  // RTK Query
  const { data, isFetching, isError, error, refetch } = useGetLearnWebinarsQuery();
  const [createWebinar, { isLoading: isCreating }] = useCreateLearnWebinarMutation();
  const [updateWebinar, { isLoading: isUpdating }] = useUpdateLearnWebinarMutation();
  const [deleteWebinar, { isLoading: isDeleting }] = useDeleteLearnWebinarMutation();
  const [uploadAdminFile, { isLoading: isUploading }] = useUploadAdminFileMutation();

  const webinars = useMemo(() => extractWebinars(data), [data]);

  const filteredWebinars = useMemo(() => {
    return webinars.filter((w) => {
      const matchSearch =
        !searchQuery ||
        w.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        w.code?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        w.videoUrl?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchStatus =
        statusFilter === 'All'
          ? true
          : statusFilter === 'Active'
          ? w.isActive === true
          : w.isActive === false;
      return matchSearch && matchStatus;
    });
  }, [webinars, searchQuery, statusFilter]);

  const totalCount = filteredWebinars.length;
  const paginatedWebinars = useMemo(() => {
    const start = (pageNumber - 1) * PAGE_SIZE;
    return filteredWebinars.slice(start, start + PAGE_SIZE);
  }, [filteredWebinars, pageNumber, PAGE_SIZE]);

  // Handlers
  const handleOpenCreate = () => {
    const maxOrder = webinars.reduce((max, w) => Math.max(max, w.displayOrder ?? 0), 0);
    setSelectedWebinar(null);
    setVideoFile(null);
    setForm({
      code: '',
      title: '',
      durationMinutes: 45,
      videoUrl: '',
      displayOrder: maxOrder + 1,
      isActive: true,
    });
    setFormErrors({});
    setDrawerMode('create');
  };

  const handleOpenEdit = (webinar: LearnWebinar) => {
    setSelectedWebinar(webinar);
    setVideoFile(null);
    setForm({
      code: webinar.code || '',
      title: webinar.title || '',
      durationMinutes: webinar.durationMinutes ?? 45,
      videoUrl: webinar.videoUrl || '',
      displayOrder: webinar.displayOrder ?? 1,
      isActive: webinar.isActive ?? true,
    });
    setFormErrors({});
    setDrawerMode('edit');
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!form.title.trim()) errors.title = 'Title is required';
    if (!form.code.trim()) errors.code = 'Webinar slug/code is required';
    else if (!/^[a-zA-Z0-9_-]+$/.test(form.code.trim())) {
      errors.code = 'Code can only contain letters, numbers, hyphens and underscores';
    }
    if (!videoFile && (drawerMode === 'create' || !form.videoUrl.trim())) {
      errors.videoFile = 'Choose a video to upload.';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      const videoUrl = videoFile ? await uploadWebinarVideo(videoFile) : form.videoUrl.trim();
      const payload = { ...form, videoUrl };
      if (drawerMode === 'create') {
        await createWebinar(payload).unwrap();
      } else if (drawerMode === 'edit' && selectedWebinar) {
        await updateWebinar({ id: selectedWebinar.id, body: payload }).unwrap();
      }
      toast.success(`Webinar "${form.title}" saved successfully.`, 'Webinar Saved');
      setDrawerMode(null);
      setVideoFile(null);
      refetch();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to save webinar.'), 'Save Failed');
    }
  };

  async function uploadWebinarVideo(file: File): Promise<string> {
    const uploaded = await uploadAdminFile({ file }).unwrap();
    const videoUrl = uploaded.data?.playbackUrl || uploaded.data?.url;
    if (!videoUrl || !/^https?:\/\//i.test(videoUrl)) {
      throw new Error('The upload API did not return a valid video playback URL.');
    }
    return videoUrl;
  }

  const handleVideoFileSelect = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('video/')) {
      toast.error('Choose a video file for the webinar.', 'Unsupported File');
      return;
    }
    setVideoFile(file);
    setFormErrors((current) => ({ ...current, videoFile: '' }));
  };

  const handleToggleActive = async (webinar: LearnWebinar) => {
    try {
      await updateWebinar({
        id: webinar.id,
        body: {
          code: webinar.code,
          title: webinar.title,
          durationMinutes: webinar.durationMinutes,
          videoUrl: webinar.videoUrl,
          displayOrder: webinar.displayOrder,
          isActive: !webinar.isActive,
        },
      }).unwrap();
      toast.success(
        `Webinar "${webinar.title}" is now ${!webinar.isActive ? 'Active' : 'Hidden'}.`,
        'Status Updated'
      );
      refetch();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to update webinar status.'), 'Update Error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteWebinar(deleteTarget.id).unwrap();
      toast.success(`Webinar "${deleteTarget.title}" deleted.`, 'Webinar Deleted');
      setDeleteTarget(null);
      refetch();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to delete webinar.'), 'Delete Failed');
    }
  };

  return (
    <div className="space-y-4 pb-12 w-full font-sans">
      <Hero
        title="Webinars & Masterclasses"
        subtitle="Manage educational webinars, video recordings, masterclass durations, and streaming feeds"
        loading={isFetching && webinars.length === 0}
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
            <Plus size={14} /> Add Webinar
          </button>
          </>
        }
        stats={[
          { label: 'Webinars', value: webinars.length, hint: 'Everything in the library', icon: <Layers size={18} /> },
          { label: 'Live in the app', value: webinars.filter((x) => x.isActive).length, hint: 'Customers can see these now', icon: <Eye size={18} /> },
          { label: 'Hidden', value: webinars.filter((x) => !x.isActive).length, hint: 'Drafts and switched-off webinars', icon: <EyeOff size={18} /> },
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
              placeholder="Search webinar title, code or URL..."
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
                  Failed to load webinars
                </h4>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {getApiErrorMessage(error, 'An error occurred while fetching video webinar records.')}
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
                      className="h-56 rounded-lg bg-gray-50 dark:bg-gray-800/40 border border-gray-200 dark:border-gray-800 animate-pulse p-4 flex flex-col justify-between"
                    >
                      <div className="w-full h-28 bg-gray-200 dark:bg-gray-750 rounded" />
                      <div className="space-y-2 mt-3">
                        <div className="w-32 h-4 bg-gray-200 dark:bg-gray-700 rounded" />
                        <div className="w-full h-4 bg-gray-100 dark:bg-gray-750 rounded" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredWebinars.length === 0 ? (
                <div className="py-16 text-center">
                  <Video className="mx-auto text-gray-300 dark:text-gray-600 mb-2" size={36} />
                  <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
                    No webinars found
                  </h4>
                  <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
                    {searchQuery || statusFilter !== 'All'
                      ? 'No masterclasses match your current filter criteria.'
                      : 'No webinars created yet. Click "+ Add Webinar" to link your first video masterclass.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {paginatedWebinars.map((webinar) => (
                    <WebinarCard
                      key={webinar.id}
                      webinar={webinar}
                      onView={() => setViewWebinar(webinar)}
                      onPreview={() => setPreviewWebinar(webinar)}
                      onEdit={() => handleOpenEdit(webinar)}
                      onDelete={() => setDeleteTarget(webinar)}
                      onToggle={() => handleToggleActive(webinar)}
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
                    <th>Webinar</th>
                    <th>Duration</th>
                    <th>Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-800 font-sans">
                  {isFetching ? (
                    <TableSkeletonRows rows={7} columns={WEBINAR_SKELETON_COLS} />
                  ) : filteredWebinars.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-8 text-center">
                        <Video className="mx-auto text-gray-300 dark:text-gray-600 mb-2" size={36} />
                        <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
                          No webinars found
                        </h4>
                        <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
                          {searchQuery || statusFilter !== 'All'
                            ? 'No masterclasses match your current filter criteria.'
                            : 'No webinars created yet. Click "+ Add Webinar" to link your first video masterclass.'}
                        </p>
                      </td>
                    </tr>
                  ) : (
                    paginatedWebinars.map((webinar) => (
                      <WebinarRow
                        key={webinar.id}
                        webinar={webinar}
                        onView={() => setViewWebinar(webinar)}
                        onPreview={() => setPreviewWebinar(webinar)}
                        onEdit={() => handleOpenEdit(webinar)}
                        onDelete={() => setDeleteTarget(webinar)}
                        onToggle={() => handleToggleActive(webinar)}
                      />
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {!isFetching && !isError && filteredWebinars.length > 0 && (
          <Pager page={pageNumber} pageSize={PAGE_SIZE} total={totalCount} onChange={setPageNumber} />
        )}
      </div>

      {/* ── Create / Edit Drawer ──────────────────────────────────────────── */}
      <Drawer
        open={Boolean(drawerMode)}
        onClose={() => {
          setDrawerMode(null);
          setVideoFile(null);
        }}
        size={480}
        destroyOnClose
        maskClosable={false}
        className="dark:bg-gray-900"
        title={
          <div className="flex items-center gap-2 text-gray-900 dark:text-white">
            <Video size={18} className="text-[#961A1C]" />
            <h3 className="text-sm font-semibold">
              {drawerMode === 'create' ? 'Add Video Webinar' : 'Edit Webinar'}
            </h3>
          </div>
        }
      >
        <form onSubmit={handleSubmit} className="flex flex-col h-full">
          <div className="flex-1 overflow-y-auto space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Webinar Title *
              </label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Navigating Volatility in Emerging Markets"
                className={`w-full px-3 py-2 bg-white dark:bg-gray-800 border rounded-md text-xs text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#961A1C] ${
                  formErrors.title ? 'border-red-500' : 'border-gray-200 dark:border-gray-700'
                }`}
              />
              {formErrors.title && <p className="text-xs text-red-500 mt-1">{formErrors.title}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Webinar Code / Slug *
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
                placeholder="e.g. emerging_markets_masterclass"
                className={`w-full px-3 py-2 bg-white dark:bg-gray-800 border rounded-md text-xs font-mono text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#961A1C] ${
                  formErrors.code ? 'border-red-500' : 'border-gray-200 dark:border-gray-700'
                }`}
              />
              {formErrors.code && <p className="text-xs text-red-500 mt-1">{formErrors.code}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Duration (Minutes)
              </label>
              <input
                type="number"
                min={1}
                value={form.durationMinutes}
                onChange={(e) =>
                  setForm({ ...form, durationMinutes: parseInt(e.target.value) || 45 })
                }
                className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md text-xs font-mono text-gray-900 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                Webinar Video {drawerMode === 'create' || videoFile ? '*' : '(Optional replacement)'}
              </label>
              {form.videoUrl && !videoFile && (
                <a
                  href={form.videoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mb-2 block truncate text-[11px] text-blue-600 hover:underline"
                >
                  Current uploaded video
                </a>
              )}
              <label
                className={`flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed px-3 py-4 text-xs text-gray-600 hover:border-[#961A1C] ${
                  formErrors.videoFile ? 'border-red-500' : 'border-gray-300'
                }`}
              >
                <Upload size={15} />
                <span>{videoFile?.name || 'Choose a video to upload'}</span>
                <input
                  type="file"
                  accept="video/*"
                  className="hidden"
                  disabled={isCreating || isUpdating || isUploading}
                  onChange={(event) => {
                    handleVideoFileSelect(event.target.files?.[0]);
                    event.target.value = '';
                  }}
                />
              </label>
              {formErrors.videoFile && (
                <p className="mt-1 text-xs text-red-500">{formErrors.videoFile}</p>
              )}
              <p className="mt-1 text-[11px] text-gray-500">
                The selected video is uploaded to the streaming service. Its playback URL is saved with the webinar.
                {drawerMode === 'edit' && ' Leave this empty to keep the current video.'}
              </p>
            </div>

            <div className="p-3 rounded-md bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-800/40">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-emerald-800 dark:text-emerald-400 block">
                    Active Status
                  </span>
                  <p className="text-[11px] text-gray-600 dark:text-gray-300 mt-0.5">
                    Make this masterclass accessible in mobile feed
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
              disabled={isCreating || isUpdating || isUploading}
              className="w-full py-2 px-4 bg-gray-950 hover:bg-gray-800 text-white rounded-md text-xs font-semibold shadow-xs transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {isCreating || isUpdating || isUploading ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Check size={14} />
              )}
              <span>{drawerMode === 'create' ? 'Publish Webinar' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </Drawer>

      {/* ── Webinar Details Drawer ───────────────────────────────────────── */}
      <WebinarDetailsDrawer
        webinar={viewWebinar}
        onClose={() => setViewWebinar(null)}
        onEdit={(w) => {
          setViewWebinar(null);
          handleOpenEdit(w);
        }}
        onPreview={(w) => {
          setPreviewWebinar(w);
        }}
      />

      {/* ── Video Player Modal ────────────────────────────────────────────── */}
      <Modal
        open={Boolean(previewWebinar)}
        onCancel={() => setPreviewWebinar(null)}
        footer={null}
        width={720}
        centered
        destroyOnClose
        className="dark:bg-gray-900"
      >
        {previewWebinar && (
          <div className="p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-800 pb-2">
              <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                {previewWebinar.title}
              </h3>
              <span className="text-xs font-mono text-gray-400 flex items-center gap-1">
                <Clock size={12} /> {previewWebinar.durationMinutes} min
              </span>
            </div>

            <div className="relative aspect-video rounded-md overflow-hidden bg-black flex items-center justify-center">
              {previewWebinar.videoUrl.includes('youtube.com') ||
              previewWebinar.videoUrl.includes('youtu.be') ? (
                <iframe
                  src={
                    previewWebinar.videoUrl.includes('watch?v=')
                      ? previewWebinar.videoUrl.replace('watch?v=', 'embed/')
                      : previewWebinar.videoUrl
                  }
                  title={previewWebinar.title}
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <div className="text-center p-6 text-white space-y-3">
                  <Play size={40} className="mx-auto text-[#961A1C]" />
                  <p className="text-xs text-gray-300 font-mono break-all max-w-md mx-auto">
                    {previewWebinar.videoUrl}
                  </p>
                  <a
                    href={previewWebinar.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-gray-950 text-white text-xs font-semibold hover:bg-gray-800 transition"
                  >
                    <span>Open External Video Stream</span>
                    <ExternalLink size={12} />
                  </a>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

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
          <h3 className="text-sm font-bold text-gray-900 dark:text-white">Delete Webinar</h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Are you sure you want to delete{' '}
            <strong className="text-gray-800 dark:text-gray-200">&quot;{deleteTarget?.title}&quot;</strong>?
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

function WebinarRow({
  webinar,
  onView,
  onPreview,
  onEdit,
  onDelete,
  onToggle,
}: {
  webinar: LearnWebinar;
  onView: () => void;
  onPreview: () => void;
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
              {webinar.title}
            </button>
            {webinar.videoUrl && (
              <a href={webinar.videoUrl} target="_blank" rel="noopener noreferrer" className="mt-0.5 block max-w-xs truncate text-[13px] text-[#2f4ce0] hover:underline">
                {webinar.videoUrl}
              </a>
            )}
          </div>
        </div>
      </td>
      <td className="whitespace-nowrap text-gray-700 dark:text-gray-300">{webinar.durationMinutes} min</td>
      <td className="whitespace-nowrap">
        <LiveStatus live={webinar.isActive} offLabel="Hidden" />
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
          <button
            onClick={onPreview}
            className="text-[11px] font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 px-2 py-0.5 rounded border border-gray-200 dark:border-gray-700 transition-colors cursor-pointer flex items-center gap-1"
            title="Preview Video Player"
          >
            <Play size={10} className="fill-current text-[#961A1C]" />
            Watch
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
                  key: 'preview',
                  label: 'Play Webinar',
                  icon: <Play size={13} />,
                  onClick: onPreview,
                },
                {
                  key: 'edit',
                  label: 'Edit Webinar',
                  icon: <Pencil size={13} />,
                  onClick: onEdit,
                },
                {
                  key: 'toggle',
                  label: webinar.isActive ? 'Hide Webinar' : 'Activate Webinar',
                  icon: <Check size={13} />,
                  onClick: onToggle,
                },
                {
                  type: 'divider',
                },
                {
                  key: 'delete',
                  label: 'Delete Webinar',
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

// ─── Webinar Card Component (Used for Cards View) ─────────────────────────────
function WebinarCard({
  webinar,
  onView,
  onPreview,
  onEdit,
  onDelete,
  onToggle,
}: {
  webinar: LearnWebinar;
  onView: () => void;
  onPreview: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onToggle: () => void;
}) {
  return (
    <div className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-gray-200 bg-white transition-transform hover:-translate-y-0.5 dark:border-gray-800 dark:bg-gray-900">
      {/* Video Thumbnail Header */}
      <div className="relative flex h-36 w-full items-center justify-center bg-[#fbecec]">
        <button
          onClick={onPreview}
          className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-white text-[#961A1C] transition-transform group-hover:scale-110"
          title="Play Webinar"
        >
          <Play size={18} className="ml-0.5 fill-current" />
        </button>
        <span className="absolute bottom-3 left-3 rounded-full bg-white px-3 py-1 text-xs font-semibold text-gray-950">{webinar.durationMinutes} min</span>
        <span className="absolute right-3 top-3">
          <LiveStatus live={webinar.isActive} />
        </span>
      </div>

      {/* Card Content */}
      <div className="p-3.5 flex-1 flex flex-col justify-between">
        <div>
          <h3
            onClick={onView}
            className="text-[15px] font-bold text-gray-950 dark:text-white hover:text-[#961A1C] dark:hover:text-[#e05557] transition-colors cursor-pointer line-clamp-2 leading-snug"
            title={webinar.title}
          >
            {webinar.title}
          </h3>
        </div>

        {/* Footer Actions */}
        <div className="pt-3 mt-3 border-t border-gray-100 dark:border-gray-800/80 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              onClick={onView}
              className="btn-ink btn-ink--sm"
            >
              Details
            </button>
            <button
              onClick={onPreview}
              className="px-2 py-1 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded border border-gray-200 dark:border-gray-700 transition cursor-pointer flex items-center gap-1"
            >
              <Play size={10} className="fill-current text-[#961A1C]" />
              Watch
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={onEdit}
              className="p-1 text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 rounded transition cursor-pointer"
              title="Edit Webinar"
            >
              <Pencil size={13} />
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
                    key: 'preview',
                    label: 'Play Webinar',
                    icon: <Play size={13} />,
                    onClick: onPreview,
                  },
                  {
                    key: 'edit',
                    label: 'Edit Webinar',
                    icon: <Pencil size={13} />,
                    onClick: onEdit,
                  },
                  {
                    key: 'toggle',
                    label: webinar.isActive ? 'Hide Webinar' : 'Activate Webinar',
                    icon: <Check size={13} />,
                    onClick: onToggle,
                  },
                  { type: 'divider' },
                  {
                    key: 'delete',
                    label: 'Delete Webinar',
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
      </div>
    </div>
  );
}

// ─── Webinar Details Drawer (Cards Layout) ────────────────────────────────────
function WebinarDetailsDrawer({
  webinar,
  onClose,
  onEdit,
  onPreview,
}: {
  webinar: LearnWebinar | null;
  onClose: () => void;
  onEdit: (w: LearnWebinar) => void;
  onPreview: (w: LearnWebinar) => void;
}) {
  return (
    <Drawer
      open={Boolean(webinar)}
      onClose={onClose}
      size={580}
      destroyOnClose
      className="dark:bg-gray-900"
      title={
        <div className="flex items-center justify-between w-full pr-4 text-gray-900 dark:text-white">
          <div className="flex items-center gap-2">
            <Video size={18} className="text-[#961A1C]" />
            <h3 className="text-sm font-semibold">Webinar Details</h3>
          </div>
          {webinar && (
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${
                webinar.isActive
                  ? 'text-emerald-700 bg-emerald-50 dark:bg-emerald-900/30 dark:text-emerald-400'
                  : 'text-gray-600 bg-gray-100 dark:bg-gray-800 dark:text-gray-400'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  webinar.isActive ? 'bg-emerald-500' : 'bg-gray-400'
                }`}
              />
              {webinar.isActive ? 'Active' : 'Hidden'}
            </span>
          )}
        </div>
      }
    >
      {webinar && (
        <div className="flex flex-col h-full">
          <div className="flex-1 overflow-y-auto space-y-4 pr-1 [scrollbar-width:none]">
            {/* Card 1: Video Player / Play Card */}
            <div className="rounded-lg overflow-hidden border border-gray-200 dark:border-gray-800 bg-gray-900 relative shadow-xs">
              <div className="relative w-full h-52 flex flex-col items-center justify-center text-center p-4">
                <button
                  onClick={() => onPreview(webinar)}
                  className="w-14 h-14 rounded-full bg-gray-950 hover:bg-gray-800 text-white flex items-center justify-center shadow-xl transform hover:scale-110 transition cursor-pointer mb-2"
                  title="Launch Video Player"
                >
                  <Play size={24} className="ml-1 fill-white" />
                </button>
                <p className="text-xs font-semibold text-gray-200">
                  Click to play stream
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <span className="px-2 py-0.5 rounded bg-black/60 text-white font-mono text-[11px] flex items-center gap-1 backdrop-blur-xs">
                    <Clock size={11} /> {webinar.durationMinutes} minutes
                  </span>
                </div>
              </div>
            </div>

            {/* Card 2: Overview Card */}
            <div className="p-4 rounded-lg bg-white dark:bg-gray-850 border border-gray-200 dark:border-gray-800 shadow-xs space-y-2">
              <span className="text-[11px] font-semibold text-gray-400 dark:text-gray-500 font-mono">
                Webinar Masterclass
              </span>
              <h2 className="text-xl font-normal text-gray-900 dark:text-gray-50 leading-snug tracking-tight">
                {webinar.title}
              </h2>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="font-mono text-xs text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 px-2.5 py-0.5 rounded border border-gray-200 dark:border-gray-700">
                  Slug: {webinar.code}
                </span>
              </div>
            </div>

            {/* Card 3: Stream URL Card */}
            {webinar.videoUrl && (
              <div className="p-4 rounded-lg bg-gray-50 dark:bg-gray-850/60 border border-gray-200 dark:border-gray-800 space-y-2">
                <span className="text-[11px] font-semibold text-gray-400 dark:text-gray-500 font-mono">
                  Video Link
                </span>
                <div className="flex items-center justify-between gap-2 p-2.5 rounded bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs">
                  <span className="font-mono text-gray-800 dark:text-gray-200 truncate flex-1">
                    {webinar.videoUrl}
                  </span>
                  <a
                    href={webinar.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-gray-950 hover:bg-gray-800 text-white text-[11px] font-semibold shrink-0 transition"
                  >
                    <span>Open URL</span>
                    <ExternalLink size={11} />
                  </a>
                </div>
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
              onClick={() => onEdit(webinar)}
              className="px-3.5 py-1.5 rounded-md bg-gray-950 hover:bg-gray-800 text-white text-xs font-semibold shadow-xs transition flex items-center gap-1.5 cursor-pointer"
            >
              <Pencil size={13} />
              <span>Edit Webinar</span>
            </button>
          </div>
        </div>
      )}
    </Drawer>
  );
}
