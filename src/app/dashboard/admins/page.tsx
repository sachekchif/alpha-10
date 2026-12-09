'use client';

import { Hero } from '@/components/ui/Hero';
import { Pill } from '@/components/ui/Record';
import type { ApiFailure } from '@/lib/apiError';
import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Pagination, Modal, Select, Drawer } from 'antd';
import { Users, UserPlus, Search, X, Loader2, AlertCircle, RefreshCw, UserCheck, ShieldAlert, Mail, Copy, Check, Calendar, Crown, ExternalLink, Shield, UserX } from 'lucide-react';
import { RoleGuard } from '@/auth/components/RoleGuard';
import {
  useGetAdminUsersQuery,
  useCreateAdminUserMutation,
  AdminUser,
} from '@/auth/services/adminApi';
import { useToast } from '@/auth/components/ToastContainer';

const ROLES_OPTIONS = [
  { value: 'All', label: 'All Roles' },
  { value: 'SuperAdmin', label: 'SuperAdmin' },
  { value: 'Control', label: 'Control' },
  { value: 'Approver', label: 'Approver' },
  { value: 'Initiator', label: 'Initiator' },
  { value: 'Audit', label: 'Audit' },
  { value: 'Operations', label: 'Operations' },
];

const CREATABLE_ROLES = ['Control', 'Approver', 'Initiator', 'Audit', 'Operations'];

function roleBadgeColor(role: string) {
  const r = (role || '').toLowerCase();
  if (r.includes('super')) return 'bg-red-50 text-[#961A1C] dark:bg-red-950/40 dark:text-red-400 border border-red-200 dark:border-red-800';
  if (r.includes('control')) return 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400 border border-blue-200 dark:border-blue-800';
  if (r.includes('audit')) return 'bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-400 border border-purple-200 dark:border-purple-800';
  if (r.includes('approv')) return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800';
  if (r.includes('initiat')) return 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200 dark:border-amber-800';
  return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300 border border-gray-200 dark:border-gray-700';
}

export default function AdminManagementPage() {
  return (
    <RoleGuard allowedRoles={['SuperAdmin', 'Control']}>
      <AdminManagementContent />
    </RoleGuard>
  );
}

function AdminManagementContent() {
  const router = useRouter();
  const toast = useToast();

  // Filters & pagination
  const [roleFilter, setRoleFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Inactive'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  // Selected admin for Drawer
  const [viewAdmin, setViewAdmin] = useState<AdminUser | null>(null);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', role: 'Control' });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const { data, isFetching, isError, refetch } = useGetAdminUsersQuery({
    pageNumber,
    pageSize,
    role: roleFilter !== 'All' ? roleFilter : undefined,
  });

  const [createAdmin, { isLoading: isCreating }] = useCreateAdminUserMutation();

  // Normalise response
  const rawData = data?.data;
  const rawBag = rawData as { users?: unknown; items?: unknown; data?: unknown; totalCount?: number } | undefined;
  const items: AdminUser[] = Array.isArray(rawData)
    ? rawData
    : Array.isArray(rawBag?.users)
    ? (rawBag.users as AdminUser[])
    : Array.isArray(rawBag?.items)
    ? (rawBag.items as AdminUser[])
    : Array.isArray(rawBag?.data)
    ? (rawBag.data as AdminUser[])
    : [];

  const totalCount: number = rawBag?.totalCount ?? items.length;

  const filtered = useMemo(() => {
    let result = items;

    // Status filter
    if (statusFilter === 'Active') {
      result = result.filter((u) => u.isActive !== false);
    } else if (statusFilter === 'Inactive') {
      result = result.filter((u) => u.isActive === false);
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (u) =>
          `${u.firstName} ${u.lastName}`.toLowerCase().includes(q) ||
          u.email?.toLowerCase().includes(q) ||
          u.role?.toLowerCase().includes(q) ||
          u.id?.toLowerCase().includes(q)
      );
    }

    return result;
  }, [items, searchQuery, statusFilter]);

  // Statistics summaries
  const superAdminCount = useMemo(
    () => items.filter((u) => u.role?.toLowerCase().includes('super')).length,
    [items]
  );

  const activeCount = useMemo(
    () => items.filter((u) => u.isActive !== false).length,
    [items]
  );

  const inactiveCount = useMemo(
    () => items.filter((u) => u.isActive === false).length,
    [items]
  );

  function validateForm() {
    const errors: Record<string, string> = {};
    if (!form.firstName.trim()) errors.firstName = 'First name is required';
    if (!form.lastName.trim()) errors.lastName = 'Last name is required';
    if (!form.email.trim()) errors.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) errors.email = 'Invalid email address';
    if (!form.role) errors.role = 'Role is required';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!validateForm()) return;
    try {
      await createAdmin(form).unwrap();
      toast.success(
        `${form.firstName} ${form.lastName} has been created. Login credentials have been sent to their email.`,
        'Admin Created'
      );
      setIsModalOpen(false);
      setForm({ firstName: '', lastName: '', email: '', role: 'Control' });
      setFormErrors({});
      refetch();
    } catch (caught: unknown) {
      const err = caught as ApiFailure;
      const msg = err?.data?.statusMessage || err?.data?.message || 'Failed to create admin. Please try again.';
      toast.error(msg, 'Create Failed');
    }
  }

  return (
    <div className="space-y-4 pb-12 w-full font-sans">
      
      <Hero
        title="Admin Management"
        subtitle="Staff accounts, their roles and who can sign in."
        loading={isFetching}
        error={isError}
        actions={
          <>
            <button type="button" onClick={() => refetch()} disabled={isFetching} className="btn-quiet">
              <RefreshCw size={13} className={isFetching ? 'animate-spin' : ''} /> Refresh
            </button>
            <button type="button" id="add-admin-btn" onClick={() => setIsModalOpen(true)} className="btn-ink">
              <UserPlus size={14} /> Add Admin
            </button>
          </>
        }
        stats={[
          { label: 'Total admins', value: totalCount, hint: 'Registered staff', icon: <Users size={18} /> },
          { label: 'Active', value: activeCount, hint: 'Can sign in', icon: <UserCheck size={18} /> },
          { label: 'Inactive', value: inactiveCount, hint: 'Suspended or deactivated', icon: <UserX size={18} /> },
          { label: 'Super admins', value: superAdminCount, hint: 'Full access', icon: <ShieldAlert size={18} /> },
        ]}
      />

      {/* ── Main Content Card (New Table Design) ────────────────────────────── */}
      <div className="flex flex-col">
        
        {/* Filters Toolbar */}
        <div className="table-toolbar mb-3">
          
          {/* Search Box */}
          <div className="relative min-w-[220px] flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" size={13} />
            <input
              type="text"
              placeholder="Search by name, email, role or ID..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPageNumber(1);
              }}
              className="w-full pl-8 pr-3 py-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded text-xs text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#961A1C]"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X size={12} />
              </button>
            )}
          </div>

          {/* Role Filter */}
          <Select
            size="small"
            value={roleFilter}
            onChange={(val) => {
              setRoleFilter(val);
              setPageNumber(1);
            }}
            className="w-36 text-xs"
            options={ROLES_OPTIONS}
          />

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
              { value: 'Inactive', label: 'Inactive only' },
            ]}
          />

          {/* Reset Filters */}
          {(searchQuery || roleFilter !== 'All' || statusFilter !== 'All') && (
            <button
              onClick={() => {
                setSearchQuery('');
                setRoleFilter('All');
                setStatusFilter('All');
                setPageNumber(1);
              }}
              className="text-[11px] text-gray-500 hover:text-[#961A1C] underline font-medium cursor-pointer"
            >
              Reset filters
            </button>
          )}

        </div>

        {/* Content Table */}
        <div className="min-h-[320px]">
          {isFetching ? (
            <div className="flex flex-col items-center justify-center py-20 gap-2.5 text-gray-400 font-mono text-xs">
              <Loader2 size={22} className="animate-spin text-[#961A1C]" />
              <span>Loading administrator profiles...</span>
            </div>
          ) : isError ? (
            <div className="flex flex-col items-center justify-center py-16 px-6 gap-3 text-center">
              <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/40 flex items-center justify-center">
                <AlertCircle size={20} className="text-[#961A1C]" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                  Failed to load admin accounts
                </h4>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Unable to retrieve admin user list from the server.
                </p>
              </div>
              <button
                onClick={() => refetch()}
                className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-950 hover:bg-gray-800 text-white rounded-md text-xs font-semibold shadow-2xs transition cursor-pointer"
              >
                <span>Retry Fetch</span>
              </button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 gap-2 text-gray-400 text-xs">
              <Users size={32} className="opacity-25" />
              <span className="font-medium text-gray-600 dark:text-gray-300">No admin accounts found</span>
              <span className="text-[11px] text-gray-400">Try adjusting your search criteria or role filters</span>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="platform-table w-full text-left text-xs border-collapse">
                <thead className="text-[11px] font-semibold text-gray-600 dark:text-gray-400 bg-gray-100/75 dark:bg-gray-800/80 font-mono">
                  <tr>
                    <th className="px-3 py-2 border-b min-w-[280px]">
                      Admin Profile
                    </th>
                    <th className="px-3 py-2 border-b whitespace-nowrap">
                      Security Role
                    </th>
                    <th className="px-3 py-2 text-center border-b whitespace-nowrap">
                      Account Status
                    </th>
                    <th className="px-3 py-2 border-b whitespace-nowrap">
                      Created Date
                    </th>
                    <th className="px-3 py-2 text-center border-b border-gray-200 dark:border-gray-700 whitespace-nowrap">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {filtered.map((admin) => {
                    const fullName = `${admin.firstName || ''} ${admin.lastName || ''}`.trim() || '—';
                    const isUserActive = admin.isActive !== false;

                    return (
                      <tr
                        key={admin.id}
                        className="hover:bg-blue-50/20 dark:hover:bg-gray-800/40 transition-colors group"
                      >
                        <td className="min-w-[200px]">
                          <button
                            onClick={() => setViewAdmin(admin)}
                            className="block cursor-pointer truncate text-left font-medium text-gray-900 hover:text-[#961A1C] dark:text-white"
                            title={fullName}
                          >
                            {fullName}
                          </button>
                          <div className="text-xs text-gray-500">{admin.email}</div>
                        </td>
                        <td className="whitespace-nowrap text-[13px]">{admin.role?.replace(/([a-z])([A-Z])/g, '$1 $2')}</td>
                        <td className="whitespace-nowrap">
                          <Pill tone={isUserActive ? 'good' : 'bad'}>{isUserActive ? 'Active' : 'Inactive'}</Pill>
                        </td>
                        <td className="whitespace-nowrap text-[13px] text-gray-600">
                          {admin.createdAt
                            ? new Date(admin.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
                            : '—'}
                        </td>

                        {/* Actions */}
                        <td className="px-3 py-2 text-center align-middle border-b border-gray-200 dark:border-gray-800 whitespace-nowrap">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => setViewAdmin(admin)}
                              className="btn-ink btn-ink--sm"
                              title="Quick Profile Drawer"
                            >
                              <span>Details</span>
                            </button>

                            <button
                              onClick={() => router.push(`/dashboard/admins/${admin.id}`)}
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-gray-500 hover:text-[#961A1C] dark:hover:text-red-400 transition cursor-pointer"
                              title="Full Profile Page"
                            >
                              <ExternalLink size={12} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ── Table Footer & Antd Pagination ────────────────────────────────── */}
        {!isFetching && !isError && filtered.length > 0 && (
          <div className="px-1 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-[13px]">
            <span className="text-[13px] text-gray-500 dark:text-gray-400">
              Showing {(pageNumber - 1) * pageSize + 1}–
              {Math.min(pageNumber * pageSize, totalCount)} of {totalCount} admins
            </span>

            <Pagination
              current={pageNumber}
              pageSize={pageSize}
              total={totalCount}
              onChange={(page, pSize) => {
                setPageNumber(page);
                setPageSize(pSize);
              }}
              showSizeChanger
              pageSizeOptions={['10', '20', '50', '100']}
              size="small"
            />
          </div>
        )}
      </div>

      {/* ── Admin Details Drawer ────────────────────────────────────────────── */}
      <AdminDetailsDrawer
        admin={viewAdmin}
        onClose={() => setViewAdmin(null)}
        onViewFullProfile={(id) => {
          setViewAdmin(null);
          router.push(`/dashboard/admins/${id}`);
        }}
      />

      {/* ── Add Admin Modal ─────────────────────────────────────────────────── */}
      <Modal
        open={isModalOpen}
        onCancel={() => {
          setIsModalOpen(false);
          setFormErrors({});
        }}
        footer={null}
        width={440}
        centered
        destroyOnClose
        maskClosable={true}
      >
        <div className="py-2 text-left font-sans">
          <div className="flex items-center gap-3 pb-3 mb-4 border-b border-gray-100 dark:border-gray-800">
            <div className="w-10 h-10 rounded-lg bg-[#961A1C]/10 flex items-center justify-center shrink-0">
              <UserPlus size={20} className="text-[#961A1C]" />
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white">Add New Admin User</h3>
              <p className="text-xs text-gray-500">Login credentials will be sent to their email address.</p>
            </div>
          </div>

          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  First Name *
                </label>
                <input
                  type="text"
                  value={form.firstName}
                  onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                  className={`w-full bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white border rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#961A1C] ${
                    formErrors.firstName ? 'border-red-400' : 'border-gray-200 dark:border-gray-700'
                  }`}
                  placeholder="e.g. Samuel"
                />
                {formErrors.firstName && (
                  <p className="text-[10px] text-red-500 mt-0.5 font-mono">{formErrors.firstName}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Last Name *
                </label>
                <input
                  type="text"
                  value={form.lastName}
                  onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                  className={`w-full bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white border rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#961A1C] ${
                    formErrors.lastName ? 'border-red-400' : 'border-gray-200 dark:border-gray-700'
                  }`}
                  placeholder="e.g. Chif"
                />
                {formErrors.lastName && (
                  <p className="text-[10px] text-red-500 mt-0.5 font-mono">{formErrors.lastName}</p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Email Address *
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={`w-full bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white border rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#961A1C] ${
                  formErrors.email ? 'border-red-400' : 'border-gray-200 dark:border-gray-700'
                }`}
                placeholder="e.g. samuel.chif@alpha10.com"
              />
              {formErrors.email && (
                <p className="text-[10px] text-red-500 mt-0.5 font-mono">{formErrors.email}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Assigned Role *
              </label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#961A1C]"
              >
                {CREATABLE_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div className="p-3 bg-blue-50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/40 rounded-lg text-xs text-blue-700 dark:text-blue-300 leading-relaxed font-sans">
              A temporary password will be generated and dispatched to the user&apos;s email address. They will be prompted to reset password upon initial login.
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setIsModalOpen(false);
                  setFormErrors({});
                }}
                className="flex-1 py-2 px-4 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-800 dark:text-white font-semibold rounded-lg transition text-xs cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isCreating}
                className="flex-1 py-2 px-4 bg-gray-950 hover:bg-gray-800 text-white font-semibold rounded-lg transition text-xs disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
              >
                {isCreating ? (
                  <>
                    <Loader2 size={13} className="animate-spin" /> Creating...
                  </>
                ) : (
                  'Create Admin'
                )}
              </button>
            </div>
          </form>
        </div>
      </Modal>

    </div>
  );
}

// ─── Admin Details Drawer Component ──────────────────────────────────────────
function AdminDetailsDrawer({
  admin,
  onClose,
  onViewFullProfile,
}: {
  admin: AdminUser | null;
  onClose: () => void;
  onViewFullProfile: (id: string) => void;
}) {
  const [copiedId, setCopiedId] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  if (!admin) return null;

  const fullName = `${admin.firstName || ''} ${admin.lastName || ''}`.trim() || '—';
  const initials = `${admin.firstName?.[0] || ''}${admin.lastName?.[0] || ''}`.toUpperCase() || 'A';
  const isUserActive = admin.isActive !== false;
  const isSuper = admin.role?.toLowerCase().includes('super');

  const copyId = () => {
    if (admin.id) {
      navigator.clipboard.writeText(admin.id);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1800);
    }
  };

  const copyEmail = () => {
    if (admin.email) {
      navigator.clipboard.writeText(admin.email);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 1800);
    }
  };

  return (
    <Drawer
      open={Boolean(admin)}
      onClose={onClose}
      size={560}
      destroyOnClose
      className="dark:bg-gray-900"
      title={
        <div className="flex items-center justify-between w-full pr-4 text-gray-900 dark:text-white">
          <div className="flex items-center gap-2">
            <Shield size={18} className="text-[#961A1C]" />
            <h3 className="text-sm font-semibold">Administrator Profile</h3>
          </div>
          <span
            className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${
              isUserActive
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                : 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400 border border-red-200 dark:border-red-800'
            }`}
          >
            {isUserActive ? 'Active Account' : 'Inactive Account'}
          </span>
        </div>
      }
    >
      <div className="space-y-4 text-xs font-sans">
        
        {/* Profile Card Header Box */}
        <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-xl bg-gradient-to-tr from-[#961A1C] to-[#500e10] flex items-center justify-center text-white font-mono font-bold text-lg shadow-sm shrink-0">
              {initials}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-base font-bold text-gray-900 dark:text-white">
                  {fullName}
                </h4>
                {isSuper && (
                  <span className="p-0.5 rounded bg-red-100 dark:bg-red-950/60 text-[#961A1C] dark:text-red-400">
                    <Crown size={13} />
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 mt-1">
                <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-mono font-bold uppercase ${roleBadgeColor(admin.role)}`}>
                  <Shield size={11} />
                  <span>{admin.role}</span>
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={() => onViewFullProfile(admin.id)}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-gray-950 hover:bg-gray-800 text-white rounded-md text-xs font-semibold shadow-2xs transition cursor-pointer self-start sm:self-auto"
          >
            <span>Open Profile</span>
            <ExternalLink size={12} />
          </button>
        </div>

        {/* Account Contact & ID Box */}
        <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-800 space-y-3">
          <h5 className="text-[11px] font-mono text-gray-500 font-semibold">
            Account Credentials
          </h5>

          <div className="space-y-2">
            {/* Email */}
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-700/60">
              <div className="flex items-center gap-2">
                <Mail size={14} className="text-[#961A1C]" />
                <span className="font-mono text-gray-800 dark:text-gray-200 text-xs">
                  {admin.email}
                </span>
              </div>
              <button
                onClick={copyEmail}
                className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 p-1 rounded transition cursor-pointer"
                title="Copy Email"
              >
                {copiedEmail ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
              </button>
            </div>

            {/* Admin ID */}
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-700/60">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold text-gray-400 uppercase">ID</span>
                <span className="font-mono text-gray-600 dark:text-gray-300 text-xs truncate max-w-xs">
                  {admin.id}
                </span>
              </div>
              <button
                onClick={copyId}
                className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 p-1 rounded transition cursor-pointer"
                title="Copy ID"
              >
                {copiedId ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
              </button>
            </div>
          </div>
        </div>

        {/* Security & Access Scope Card */}
        <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-800 space-y-3">
          <h5 className="text-[11px] font-mono text-gray-500 font-semibold">
            Security Scope
          </h5>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-2.5 rounded-lg bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-700/60">
              <span className="text-[10px] text-gray-400 uppercase font-mono block">Role Scope</span>
              <span className="text-xs font-semibold text-gray-900 dark:text-white mt-0.5 block">
                {admin.role}
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-700/60">
              <span className="text-[10px] text-gray-400 uppercase font-mono block">Status</span>
              <span className={`text-xs font-semibold mt-0.5 block ${isUserActive ? 'text-emerald-600' : 'text-red-500'}`}>
                {isUserActive ? 'Authorized' : 'Suspended'}
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-700/60 col-span-2">
              <span className="text-[10px] text-gray-400 uppercase font-mono block">Registration Date</span>
              <div className="flex items-center gap-1.5 text-xs text-gray-800 dark:text-gray-200 font-mono mt-0.5">
                <Calendar size={13} className="text-gray-400" />
                <span>
                  {admin.createdAt
                    ? new Date(admin.createdAt).toLocaleDateString('en-GB', {
                        day: '2-digit',
                        month: 'long',
                        year: 'numeric',
                      })
                    : 'System Initial'}
                </span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </Drawer>
  );
}
