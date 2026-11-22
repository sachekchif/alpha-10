'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { Modal, Select, Switch, Tooltip } from 'antd';
import {
  ShieldCheck,
  Search,
  RefreshCw,
  AlertCircle,
  Loader2,
  Lock,
  Check,
  RotateCcw,
  ChevronDown,
  ChevronRight,
  ArrowRight,
} from 'lucide-react';
import { RoleGuard } from '@/auth/components/RoleGuard';
import {
  useGetPermissionsQuery,
  useUpdatePermissionsMutation,
  UpdateRolePermissionItem,
} from '@/auth/services/adminApi';
import { useToast } from '@/auth/components/ToastContainer';
import { getRoleLabel, isSuperAdmin } from '@/auth/types/auth.types';
import {
  extractPermissions,
  humanizeAction,
  permissionKey,
  HumanizedAction,
} from '@/lib/normalize';

export default function RolesPermissionsPage() {
  return (
    <RoleGuard allowedRoles={['SuperAdmin', 'Control']}>
      <RolesPermissionsContent />
    </RoleGuard>
  );
}

interface PendingChange {
  role: string;
  action: string;
  module: string;
  label: string;
  previous: boolean;
  next: boolean;
}

function RolesPermissionsContent() {
  const toast = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [moduleFilter, setModuleFilter] = useState<string>('All');
  const [onlyChanged, setOnlyChanged] = useState(false);
  const [collapsedModules, setCollapsedModules] = useState<Record<string, boolean>>({});
  const [edits, setEdits] = useState<Record<string, boolean>>({});
  const [isReviewOpen, setIsReviewOpen] = useState(false);

  const { data, isFetching, isError, error, refetch } = useGetPermissionsQuery();
  const [updatePermissions, { isLoading: isSaving }] = useUpdatePermissionsMutation();

  const matrix = useMemo(() => extractPermissions(data), [data]);

  const humanizedActions = useMemo<HumanizedAction[]>(() => {
    return matrix.actions.map((a) => humanizeAction(a));
  }, [matrix.actions]);

  const modules = useMemo<string[]>(() => {
    const set = new Set<string>();
    humanizedActions.forEach((a) => set.add(a.module));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [humanizedActions]);

  // Compute pending changes by comparing edits against server state
  const pendingChanges = useMemo<PendingChange[]>(() => {
    const list: PendingChange[] = [];
    for (const [key, nextVal] of Object.entries(edits)) {
      const [role, action] = key.split('|||');
      if (!role || !action) continue;
      if (isSuperAdmin(role)) continue;
      const baseVal = Boolean(matrix.allowed[key]);
      if (nextVal !== baseVal) {
        const info = humanizeAction(action);
        list.push({
          role,
          action,
          module: info.module,
          label: info.label,
          previous: baseVal,
          next: nextVal,
        });
      }
    }
    return list.sort(
      (a, b) =>
        a.role.localeCompare(b.role) ||
        a.module.localeCompare(b.module) ||
        a.label.localeCompare(b.label)
    );
  }, [edits, matrix.allowed]);

  // Warn before closing tab with unsaved changes
  useEffect(() => {
    if (pendingChanges.length === 0) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [pendingChanges.length]);

  const getCellValue = (role: string, action: string): boolean => {
    if (isSuperAdmin(role)) return true;
    const key = permissionKey(role, action);
    if (edits[key] !== undefined) return edits[key];
    return Boolean(matrix.allowed[key]);
  };

  const isCellDirty = (role: string, action: string): boolean => {
    if (isSuperAdmin(role)) return false;
    const key = permissionKey(role, action);
    if (edits[key] === undefined) return false;
    return edits[key] !== Boolean(matrix.allowed[key]);
  };

  const handleToggle = (role: string, action: string, nextVal: boolean) => {
    if (isSuperAdmin(role)) return;
    const key = permissionKey(role, action);
    const baseVal = Boolean(matrix.allowed[key]);
    setEdits((prev) => {
      const copy = { ...prev };
      if (nextVal === baseVal) {
        delete copy[key];
      } else {
        copy[key] = nextVal;
      }
      return copy;
    });
  };

  const handleDiscard = () => {
    setEdits({});
    setIsReviewOpen(false);
  };

  const handleConfirmSave = async () => {
    if (pendingChanges.length === 0) return;
    const payload: UpdateRolePermissionItem[] = pendingChanges.map((c) => ({
      role: c.role,
      action: c.action,
      allowed: c.next,
    }));

    try {
      await updatePermissions(payload).unwrap();
      toast.success(
        `Updated ${payload.length} permission${payload.length === 1 ? '' : 's'} successfully.`,
        'Permissions Saved'
      );
      setEdits({});
      setIsReviewOpen(false);
      refetch();
    } catch (err: any) {
      const msg =
        err?.data?.statusMessage ||
        err?.data?.detail ||
        err?.data?.title ||
        'Could not save permission changes. Please try again.';
      toast.error(msg, 'Save Failed');
    }
  };

  // Filtered actions grouped by module
  const groupedActions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = humanizedActions.filter((item) => {
      if (moduleFilter !== 'All' && item.module !== moduleFilter) return false;
      if (q) {
        const matchLabel = item.label.toLowerCase().includes(q);
        const matchModule = item.module.toLowerCase().includes(q);
        const matchRaw = item.raw.toLowerCase().includes(q);
        if (!matchLabel && !matchModule && !matchRaw) return false;
      }
      if (onlyChanged) {
        const hasDirty = matrix.roles.some((r) => isCellDirty(r, item.raw));
        if (!hasDirty) return false;
      }
      return true;
    });

    const groups: Record<string, HumanizedAction[]> = {};
    for (const act of filtered) {
      if (!groups[act.module]) groups[act.module] = [];
      groups[act.module].push(act);
    }
    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
  }, [humanizedActions, moduleFilter, searchQuery, onlyChanged, matrix.roles, edits, matrix.allowed]);

  const toggleModuleCollapse = (mod: string) => {
    setCollapsedModules((prev) => ({ ...prev, [mod]: !prev[mod] }));
  };

  const errStatus = (error as any)?.status || (error as any)?.data?.statusCode;
  const isForbidden = errStatus === 401 || errStatus === 403;

  return (
    <div className="space-y-4 pb-16 w-full font-sans">
      {/* ── Page Header ──────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-medium text-gray-900 dark:text-white leading-tight">
            Roles &amp; Permissions
          </h1>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            Choose what each admin role is allowed to do across the dashboard. Super Admin always has full access.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={13} className={isFetching ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
          {pendingChanges.length > 0 && (
            <button
              type="button"
              onClick={() => setIsReviewOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#961A1C] hover:bg-[#7a1517] rounded-md shadow-xs transition cursor-pointer"
            >
              <Check size={14} />
              <span>Review &amp; Save ({pendingChanges.length})</span>
            </button>
          )}
        </div>
      </div>

      {/* ── Main Content Card ─────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-gray-900 rounded-md border border-gray-200 dark:border-gray-800 shadow-xs overflow-hidden flex flex-col">
        {/* Filters Toolbar */}
        <div className="px-3.5 py-2.5 border-b border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900 flex flex-wrap items-center gap-2.5 text-xs">
          <div className="relative min-w-[220px] flex-1 max-w-xs">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" size={13} />
            <input
              type="text"
              placeholder="Search capability or section..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded text-xs text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#961A1C]"
            />
          </div>

          <Select
            size="small"
            value={moduleFilter}
            onChange={(val: string) => setModuleFilter(val)}
            className="w-44 text-xs"
            options={[
              { value: 'All', label: 'All Sections' },
              ...modules.map((m) => ({ value: m, label: m })),
            ]}
          />

          <label className="inline-flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300 cursor-pointer select-none ml-1">
            <Switch
              size="small"
              checked={onlyChanged}
              onChange={(checked) => setOnlyChanged(checked)}
            />
            <span>Show only unsaved changes</span>
          </label>

          {(searchQuery || moduleFilter !== 'All' || onlyChanged) && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setModuleFilter('All');
                setOnlyChanged(false);
              }}
              className="text-[11px] text-gray-500 hover:text-[#961A1C] underline font-medium cursor-pointer"
            >
              Reset filters
            </button>
          )}

          <div className="ml-auto flex items-center gap-2 text-[11px] text-gray-500 dark:text-gray-400">
            <span className="inline-flex items-center gap-1">
              <Lock size={11} className="text-gray-400" /> Super Admin is locked
            </span>
          </div>
        </div>

        {/* Matrix Body */}
        <div className="min-h-[340px]">
          {isError ? (
            <div className="flex flex-col items-center justify-center py-16 px-6 gap-3 text-center">
              <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/40 flex items-center justify-center">
                <AlertCircle size={20} className="text-[#961A1C]" />
              </div>
              <div className="max-w-md">
                <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                  {isForbidden ? 'Permission denied' : 'Failed to load permissions'}
                </h4>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {isForbidden
                    ? "You don't have permission to view or change role permissions."
                    : (error as any)?.data?.statusMessage ||
                      'Could not load the role permissions matrix right now.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => refetch()}
                className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#961A1C] hover:bg-[#7e1517] text-white rounded-md text-xs font-semibold shadow-2xs transition cursor-pointer"
              >
                <span>Try Again</span>
              </button>
            </div>
          ) : isFetching && matrix.actions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 gap-2.5 text-gray-400">
              <Loader2 size={24} className="animate-spin text-[#961A1C]" />
              <span className="text-xs font-medium">Loading roles &amp; permissions…</span>
            </div>
          ) : groupedActions.length === 0 ? (
            <div className="py-16 text-center px-4">
              <ShieldCheck className="mx-auto text-gray-300 dark:text-gray-600 mb-2" size={36} />
              <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
                No matching permissions
              </h4>
              <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
                {searchQuery || moduleFilter !== 'All' || onlyChanged
                  ? 'No capabilities match your current filter settings.'
                  : 'No role permissions have been configured yet.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="platform-table w-full text-left text-xs border-collapse">
                <thead className="text-[11px] font-semibold text-gray-600 dark:text-gray-400 bg-gray-100/80 dark:bg-gray-800/80 uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-2.5 min-w-[260px] border-b border-r border-gray-200 dark:border-gray-700 sticky left-0 bg-gray-100 dark:bg-gray-800 z-20">
                      Capability
                    </th>
                    {matrix.roles.map((role) => {
                      const locked = isSuperAdmin(role);
                      return (
                        <th
                          key={role}
                          className="px-3 py-2.5 text-center border-b border-r last:border-r-0 border-gray-200 dark:border-gray-700 whitespace-nowrap min-w-[120px]"
                        >
                          <div className="inline-flex items-center justify-center gap-1">
                            <span>{getRoleLabel(role)}</span>
                            {locked && (
                              <Tooltip title="Super Admin permissions cannot be changed">
                                <Lock size={11} className="text-gray-400" />
                              </Tooltip>
                            )}
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                  {groupedActions.map(([moduleName, actions]) => {
                    const isCollapsed = Boolean(collapsedModules[moduleName]);
                    return (
                      <React.Fragment key={moduleName}>
                        <tr
                          onClick={() => toggleModuleCollapse(moduleName)}
                          className="bg-gray-50/90 dark:bg-gray-800/50 hover:bg-gray-100/80 dark:hover:bg-gray-800 cursor-pointer select-none"
                        >
                          <td
                            colSpan={matrix.roles.length + 1}
                            className="px-3.5 py-2 border-b border-gray-200 dark:border-gray-700"
                          >
                            <div className="flex items-center gap-2">
                              {isCollapsed ? (
                                <ChevronRight size={14} className="text-gray-500" />
                              ) : (
                                <ChevronDown size={14} className="text-gray-500" />
                              )}
                              <span className="text-xs font-bold text-gray-800 dark:text-gray-200 uppercase tracking-wider">
                                {moduleName}
                              </span>
                              <span className="text-[11px] text-gray-400 font-medium">
                                ({actions.length} {actions.length === 1 ? 'action' : 'actions'})
                              </span>
                            </div>
                          </td>
                        </tr>
                        {!isCollapsed &&
                          actions.map((act) => (
                            <tr
                              key={act.raw}
                              className="hover:bg-blue-50/20 dark:hover:bg-gray-800/40 transition-colors"
                            >
                              <td className="px-4 py-2.5 align-middle border-b border-r border-gray-200 dark:border-gray-800 sticky left-0 bg-white dark:bg-gray-900 z-10">
                                <div className="font-medium text-xs text-gray-900 dark:text-white">
                                  {act.label}
                                </div>
                                <div className="text-[11px] text-gray-400 dark:text-gray-500">
                                  {act.module}
                                </div>
                              </td>
                              {matrix.roles.map((role) => {
                                const locked = isSuperAdmin(role);
                                const checked = getCellValue(role, act.raw);
                                const dirty = isCellDirty(role, act.raw);
                                return (
                                  <td
                                    key={role}
                                    className={`px-3 py-2.5 text-center align-middle border-b border-r last:border-r-0 border-gray-200 dark:border-gray-800 ${
                                      dirty
                                        ? 'bg-amber-50/70 dark:bg-amber-950/20'
                                        : ''
                                    }`}
                                  >
                                    <div className="inline-flex items-center justify-center gap-1.5">
                                      <Tooltip
                                        title={
                                          locked
                                            ? 'Super Admin always has full access'
                                            : `${getRoleLabel(role)} — ${act.label}: ${
                                                checked ? 'Allowed' : 'Not allowed'
                                              }`
                                        }
                                      >
                                        <Switch
                                          size="small"
                                          checked={checked}
                                          disabled={locked || isSaving}
                                          onChange={(next) => handleToggle(role, act.raw, next)}
                                        />
                                      </Tooltip>
                                      {dirty && (
                                        <span
                                          className="w-1.5 h-1.5 rounded-full bg-amber-500"
                                          title="Unsaved change"
                                        />
                                      )}
                                    </div>
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Sticky Unsaved Changes Bar */}
        {pendingChanges.length > 0 && (
          <div className="px-4 py-3 border-t border-amber-200 dark:border-amber-900/50 bg-amber-50/90 dark:bg-amber-950/30 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-amber-900 dark:text-amber-200">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              <span>
                <strong>
                  {pendingChanges.length} unsaved{' '}
                  {pendingChanges.length === 1 ? 'change' : 'changes'}
                </strong>{' '}
                ready to review
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDiscard}
                disabled={isSaving}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition cursor-pointer"
              >
                <RotateCcw size={12} />
                <span>Discard</span>
              </button>
              <button
                type="button"
                onClick={() => setIsReviewOpen(true)}
                disabled={isSaving}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#961A1C] hover:bg-[#7a1517] text-white text-xs font-semibold shadow-xs transition cursor-pointer"
              >
                <Check size={13} />
                <span>Review &amp; Save</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Review Changes Modal ──────────────────────────────────────────────── */}
      <Modal
        open={isReviewOpen}
        onCancel={() => setIsReviewOpen(false)}
        footer={null}
        width={520}
        centered
        destroyOnClose
        className="dark:bg-gray-900"
      >
        <div className="p-2">
          <div className="flex items-center gap-2.5 pb-3 border-b border-gray-100 dark:border-gray-800">
            <div className="w-9 h-9 rounded-lg bg-[#961A1C]/10 flex items-center justify-center text-[#961A1C]">
              <ShieldCheck size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                Confirm Permission Changes
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Review the {pendingChanges.length}{' '}
                {pendingChanges.length === 1 ? 'change' : 'changes'} below before saving.
              </p>
            </div>
          </div>

          <div className="max-h-72 overflow-y-auto divide-y divide-gray-100 dark:divide-gray-800 my-3">
            {pendingChanges.map((item) => (
              <div
                key={permissionKey(item.role, item.action)}
                className="py-2.5 px-1 flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-gray-900 dark:text-white">
                    {getRoleLabel(item.role)}
                  </div>
                  <div className="text-gray-500 dark:text-gray-400 truncate">
                    {item.module} &rarr; {item.label}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 font-semibold">
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] ${
                      item.previous
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                        : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                    }`}
                  >
                    {item.previous ? 'Allowed' : 'Off'}
                  </span>
                  <ArrowRight size={12} className="text-gray-400" />
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] ${
                      item.next
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                        : 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400'
                    }`}
                  >
                    {item.next ? 'Allowed' : 'Off'}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100 dark:border-gray-800">
            <button
              type="button"
              onClick={() => setIsReviewOpen(false)}
              disabled={isSaving}
              className="px-3.5 py-1.5 rounded-md border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmSave}
              disabled={isSaving}
              className="px-4 py-1.5 rounded-md bg-[#961A1C] hover:bg-[#7a1517] text-white text-xs font-semibold shadow-xs transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {isSaving ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
              <span>Save Permissions</span>
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
