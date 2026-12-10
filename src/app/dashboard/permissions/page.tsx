'use client';

import { Hero } from '@/components/ui/Hero';
import type { ApiFailure } from '@/lib/apiError';
import React, { useState, useMemo, useEffect } from 'react';
import { Modal, Switch } from 'antd';
import { ShieldCheck, Search, RefreshCw, AlertCircle, Loader2, Lock, Check, RotateCcw, ArrowRight, Users } from 'lucide-react';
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
  const [selectedRole, setSelectedRole] = useState('');
  const [onlyChanged, setOnlyChanged] = useState(false);
  const [edits, setEdits] = useState<Record<string, boolean>>({});
  const [isReviewOpen, setIsReviewOpen] = useState(false);

  const { data, isFetching, isError, error, refetch } = useGetPermissionsQuery();
  const [updatePermissions, { isLoading: isSaving }] = useUpdatePermissionsMutation();

  const matrix = useMemo(() => extractPermissions(data), [data]);

  const humanizedActions = useMemo<HumanizedAction[]>(() => {
    return matrix.actions.map((a) => humanizeAction(a));
  }, [matrix.actions]);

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
    } catch (caught: unknown) {
      const err = caught as ApiFailure;
      const msg =
        err?.data?.statusMessage ||
        err?.data?.detail ||
        err?.data?.title ||
        'Could not save permission changes. Please try again.';
      toast.error(msg, 'Save Failed');
    }
  };

  const role =
    matrix.roles.find((r) => r === selectedRole) ?? matrix.roles.find((r) => !isSuperAdmin(r)) ?? matrix.roles[0] ?? '';
  const locked = isSuperAdmin(role);

  // The chosen role's permissions, grouped by area of the dashboard.
  const q = searchQuery.trim().toLowerCase();
  const visible = humanizedActions.filter((item) => {
    if (q && ![item.label, item.module, item.raw].some((text) => text.toLowerCase().includes(q))) return false;
    return !onlyChanged || isCellDirty(role, item.raw);
  });
  const groupedActions = Object.entries(
    visible.reduce<Record<string, HumanizedAction[]>>((groups, action) => {
      (groups[action.module] ??= []).push(action);
      return groups;
    }, {})
  ).sort(([a], [b]) => a.localeCompare(b));

  const allowedCount = (r: string) => humanizedActions.filter((a) => getCellValue(r, a.raw)).length;

  const errStatus = (error as ApiFailure | undefined)?.status || (error as ApiFailure | undefined)?.data?.statusCode;
  const isForbidden = errStatus === 401 || errStatus === 403;

  return (
    <div className="space-y-4 pb-16 w-full font-sans">
      <Hero
        title="Roles & Permissions"
        subtitle="Pick a role on the left, then switch on what it is allowed to do."
        loading={isFetching && matrix.actions.length === 0}
        error={isError}
        actions={
          <>
            <button type="button" onClick={() => refetch()} disabled={isFetching} className="btn-quiet">
              <RefreshCw size={13} className={isFetching ? 'animate-spin' : ''} /> Refresh
            </button>
            {pendingChanges.length > 0 && (
              <button type="button" onClick={() => setIsReviewOpen(true)} className="btn-ink">
                <Check size={14} /> Review and save ({pendingChanges.length})
              </button>
            )}
          </>
        }
        stats={[
          { label: 'Roles', value: matrix.roles.length, hint: 'Admin roles in use', icon: <Users size={18} /> },
          { label: 'Capabilities', value: matrix.actions.length, hint: 'Things a role can be allowed to do', icon: <ShieldCheck size={18} /> },
          { label: 'Unsaved changes', value: pendingChanges.length, hint: 'Review and save to apply', icon: <RotateCcw size={18} /> },
        ]}
      />

      {/* ── Roles on the left, the chosen role's permissions on the right ───── */}
      <div className="flex flex-col">
        {isError ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <AlertCircle size={22} className="text-[#961A1C]" />
            <div className="max-w-md">
              <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                {isForbidden ? 'Permission denied' : 'Failed to load permissions'}
              </h4>
              <p className="mt-1 text-xs text-gray-500">
                {isForbidden
                  ? "You don't have permission to view or change role permissions."
                  : (error as ApiFailure | undefined)?.data?.statusMessage || 'Could not load the role permissions right now.'}
              </p>
            </div>
            <button type="button" onClick={() => refetch()} className="btn-ink">
              Try again
            </button>
          </div>
        ) : isFetching && matrix.actions.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2.5 py-20 text-gray-400">
            <Loader2 size={24} className="animate-spin text-[#961A1C]" />
            <span className="text-xs font-medium">Loading roles and permissions…</span>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-[240px_1fr]">
            <section aria-label="Roles">
              <h2 className="mb-2 text-sm font-bold text-gray-950 dark:text-white">1. Pick a role</h2>
              <div className="overflow-hidden rounded-2xl border border-gray-200/80 dark:border-gray-800">
                {matrix.roles.map((r) => {
                  const active = r === role;
                  const unsaved = pendingChanges.filter((change) => change.role === r).length;
                  return (
                    <button
                      key={r}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedRole(r)}
                      className={`block w-full cursor-pointer border-b border-gray-100 px-4 py-3 text-left last:border-b-0 dark:border-gray-800 ${
                        active ? 'bg-[#fbecec] dark:bg-gray-800' : 'hover:bg-[#fdf6f6] dark:hover:bg-gray-800/50'
                      }`}
                    >
                      <span className={`flex items-center gap-1.5 text-sm font-semibold ${active ? 'text-[#7a1517] dark:text-white' : 'text-gray-900 dark:text-gray-200'}`}>
                        {getRoleLabel(r)}
                        {isSuperAdmin(r) && <Lock size={12} />}
                      </span>
                      <span className="mt-0.5 block text-xs text-gray-500">
                        {isSuperAdmin(r) ? 'Everything, always' : `${allowedCount(r)} of ${humanizedActions.length} allowed`}
                        {unsaved > 0 && <span className="font-semibold text-amber-700"> · {unsaved} unsaved</span>}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section aria-label="Permissions">
              <h2 className="mb-2 text-sm font-bold text-gray-950 dark:text-white">
                2. Choose what {role ? getRoleLabel(role) : 'this role'} can do
              </h2>
              <div className="table-toolbar mb-3">
                <div className="relative min-w-[220px] max-w-xs flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
                  <input
                    type="text"
                    placeholder="Search permissions..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full border border-gray-200 bg-white pl-9 pr-3 text-gray-900 focus:border-[#961A1C] focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                  />
                </div>
                <label className="inline-flex cursor-pointer select-none items-center gap-2 text-[13px] text-gray-600 dark:text-gray-300">
                  <Switch size="small" checked={onlyChanged} onChange={setOnlyChanged} />
                  Only unsaved changes
                </label>
              </div>

              {locked && (
                <p className="mb-3 rounded-xl border border-gray-200 px-4 py-3 text-[13px] text-gray-700 dark:border-gray-800 dark:text-gray-300">
                  Super Admin can do everything. This cannot be changed.
                </p>
              )}

              <div className="overflow-hidden rounded-2xl border border-gray-200/80 dark:border-gray-800">
                {groupedActions.length === 0 ? (
                  <p className="px-4 py-12 text-center text-sm text-gray-500">No permissions match.</p>
                ) : (
                  groupedActions.map(([moduleName, actions]) => (
                    <div key={moduleName}>
                      <h3 className="bg-[#fbecec] px-4 py-2 text-[13px] font-bold text-[#7a1517] dark:bg-gray-800 dark:text-gray-200">
                        {moduleName}
                      </h3>
                      {actions.map((act) => {
                        const checked = getCellValue(role, act.raw);
                        const sentence = `${act.label} ${act.module.toLowerCase()}`;
                        return (
                          <label
                            key={act.raw}
                            className="flex cursor-pointer items-center justify-between gap-4 border-b border-gray-100 px-4 py-3.5 last:border-b-0 hover:bg-[#fdf6f6] dark:border-gray-800 dark:hover:bg-gray-800/50"
                          >
                            <span className="text-sm text-gray-900 dark:text-gray-100">{sentence}</span>
                            <span className="flex shrink-0 items-center gap-3">
                              {isCellDirty(role, act.raw) && <span className="text-xs font-semibold text-amber-700">Not saved</span>}
                              <span className={`w-20 text-right text-[13px] ${checked ? 'font-semibold text-emerald-700' : 'text-gray-400'}`}>
                                {checked ? 'Allowed' : 'No access'}
                              </span>
                              <Switch
                                aria-label={`${getRoleLabel(role)}: ${sentence}`}
                                checked={checked}
                                disabled={locked || isSaving}
                                onChange={(next) => handleToggle(role, act.raw, next)}
                              />
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        )}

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
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-gray-950 hover:bg-gray-800 text-white text-xs font-semibold shadow-xs transition cursor-pointer"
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
              className="px-4 py-1.5 rounded-md bg-gray-950 hover:bg-gray-800 text-white text-xs font-semibold shadow-xs transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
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
