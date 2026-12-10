'use client';

import { Hero } from '@/components/ui/Hero';
import { Pill } from '@/components/ui/Record';
import React, { useState, useMemo, Suspense } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { Pagination, Modal, Select, Switch } from 'antd';
import { Headphones, MessageSquare, Search, Plus, AlertCircle, X, Trash2, Edit3, RefreshCw, Layers, Sparkles } from 'lucide-react';
import { RoleGuard } from '@/auth/components/RoleGuard';
import {
  useGetAdminUsersQuery,
  useGetSupportCasesQuery,
  useGetSupportCategoriesQuery,
  useCreateSupportCategoryMutation,
  useUpdateSupportCategoryMutation,
  useDeleteSupportCategoryMutation,
  useGetSupportMacrosQuery,
  AdminUser,
  AdminUsersResponse,
  SupportCaseStatus,
  SupportCategory,
} from '@/auth/services/adminApi';
import { useGetRetailUsersQuery, type RetailUser } from '@/auth/services/retailApi';
import { listFrom } from '@/lib/listFrom';
import { waitingLabel } from '@/lib/support';
import { useToast } from '@/auth/components/ToastContainer';

function extractAdminUsers(response: { data?: AdminUsersResponse } | undefined): AdminUser[] {
  const raw = response?.data;
  if (!raw) return [];
  if (Array.isArray(raw)) return raw as AdminUser[];
  if (Array.isArray(raw.users)) return raw.users;
  if (Array.isArray(raw.items)) return raw.items;
  if (Array.isArray(raw.data)) return raw.data;
  return [];
}

function extractListItems<T>(value: T[] | { items?: T[]; data?: T[] } | undefined): T[] {
  if (!value) return [];
  return Array.isArray(value) ? value : value.items || value.data || [];
}

function getApiErrorMessage(error: unknown, fallback: string): string {
  if (typeof error !== 'object' || error === null || !('data' in error)) return fallback;
  const data = error.data;
  if (typeof data !== 'object' || data === null) return fallback;
  if ('statusMessage' in data && typeof data.statusMessage === 'string') return data.statusMessage;
  if ('message' in data && typeof data.message === 'string') return data.message;
  return fallback;
}

export default function CustomerSupportPage() {
  return (
    <RoleGuard allowedRoles={['All']}>
      <Suspense fallback={<div className="p-6 text-xs text-gray-400 font-mono">Loading support desk...</div>}>
        <SupportContent />
      </Suspense>
    </RoleGuard>
  );
}

function SupportContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const toast = useToast();

  const tabParam = searchParams?.get('tab');
  const activeTab = tabParam === 'categories' || tabParam === 'macros' ? tabParam : 'tickets';

  const handleTabChange = (tab: 'tickets' | 'categories' | 'macros') => {
    router.push(`${pathname}?tab=${tab}`);
  };

  // Filters & Pagination
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | SupportCaseStatus>('All');
  const [assignedAdminUserId, setAssignedAdminUserId] = useState('');
  const [overdueOnly, setOverdueOnly] = useState(false);

  // Category Modal State
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<SupportCategory | null>(null);
  const [categoryForm, setCategoryForm] = useState({ code: '', title: '', description: '', isActive: true });

  // RTK Query Hooks
  const { data: casesData, isFetching: isFetchingCases, isError: isCasesError, refetch: refetchCases } = useGetSupportCasesQuery({
    page: pageNumber,
    pageSize,
    status: statusFilter !== 'All' ? statusFilter : undefined,
    search: search.trim() || undefined,
    assignedAdminUserId: assignedAdminUserId || undefined,
    overdueOnly: overdueOnly || undefined,
  });
  const { data: adminUsersData, isLoading: isLoadingAdmins, isError: isAdminsError, refetch: refetchAdminUsers } =
    useGetAdminUsersQuery({ pageNumber: 1, pageSize: 100 });
  const adminUsers = useMemo(() => extractAdminUsers(adminUsersData), [adminUsersData]);

  const { data: categoriesData, refetch: refetchCategories } = useGetSupportCategoriesQuery();
  const { data: macrosData, refetch: refetchMacros } = useGetSupportMacrosQuery();

  const [createCategory, { isLoading: isCreatingCategory }] = useCreateSupportCategoryMutation();
  const [updateCategory, { isLoading: isUpdatingCategory }] = useUpdateSupportCategoryMutation();
  const [deleteCategory] = useDeleteSupportCategoryMutation();

  // Normalized cases list
  const rawCases = casesData?.data;
  const casesList = useMemo(() => extractListItems(rawCases), [rawCases]);
  const totalCasesCount = (!Array.isArray(rawCases) ? rawCases?.totalCount : undefined) ?? casesList.length;

  const categoriesList = useMemo(
    () => extractListItems(categoriesData?.data),
    [categoriesData?.data]
  );
  const macrosList = useMemo(
    () => extractListItems(macrosData?.data),
    [macrosData?.data]
  );

  const filteredCases = casesList;
  const customersQ = useGetRetailUsersQuery({ page: 1, pageSize: 100 });
  const customers = new Map(listFrom<RetailUser>((customersQ.data?.data as { users?: unknown } | undefined)?.users ?? customersQ.data?.data).map((u) => [u.id, u]));

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryForm.code.trim() || !categoryForm.title.trim()) {
      toast.error('Code and Title are required.', 'Validation Error');
      return;
    }
    try {
      if (editingCategory) {
        await updateCategory({
          id: editingCategory.id,
          body: {
            ...categoryForm,
            displayOrder: editingCategory.displayOrder ?? 1,
          },
        }).unwrap();
        toast.success(`Category "${categoryForm.title}" updated.`, 'Category Updated');
      } else {
        const maxOrder = categoriesList.reduce((max, c) => Math.max(max, c.displayOrder ?? 0), 0);
        await createCategory({
          ...categoryForm,
          displayOrder: maxOrder + 1,
        }).unwrap();
        toast.success(`Category "${categoryForm.title}" created.`, 'Category Created');
      }
      setIsCategoryModalOpen(false);
      setEditingCategory(null);
      setCategoryForm({ code: '', title: '', description: '', isActive: true });
      refetchCategories();
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Failed to save category.'), 'Error');
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (confirm('Are you sure you want to delete this support category?')) {
      try {
        await deleteCategory(id).unwrap();
        toast.success('Support category deleted.', 'Category Deleted');
        refetchCategories();
      } catch (error: unknown) {
        toast.error(getApiErrorMessage(error, 'Failed to delete category.'), 'Error');
      }
    }
  };

  return (
    <div className="space-y-4 pb-12 w-full font-sans">
      
      <Hero
        title="Customer Support Desk"
        subtitle="Answer customer questions, assign cases and track them to resolution."
        loading={isFetchingCases}
        error={isCasesError}
        actions={
          <>
            <button type="button" onClick={() => {
              refetchCases();
              refetchAdminUsers();
              refetchCategories();
              refetchMacros();
            }} disabled={isFetchingCases} className="btn-quiet">
              <RefreshCw size={13} className={isFetchingCases ? 'animate-spin' : ''} /> Refresh
            </button>
            {activeTab === 'categories' && (
              <button
                type="button"
                onClick={() => {
                  setEditingCategory(null);
                  setCategoryForm({ code: '', title: '', description: '', isActive: true });
                  setIsCategoryModalOpen(true);
                }}
                className="btn-ink"
              >
                <Plus size={14} /> Add Category
              </button>
            )}
          </>
        }
        stats={[
          { label: 'Tickets', value: totalCasesCount.toLocaleString(), hint: 'Matching the current filters', icon: <Headphones size={18} /> },
          { label: 'Categories', value: categoriesList.length, hint: 'Ways customers can raise an issue', icon: <Layers size={18} /> },
          { label: 'Canned replies', value: macrosList.length, hint: 'Ready-made answers', icon: <MessageSquare size={18} /> },
        ]}
      />

      {/* ── Main Tabbed Content Card (New Table Design) ─────────────────────── */}
      <div className="flex flex-col">
        
        {/* Navigation Tabs Header */}
        <div className="mb-4 flex items-center justify-between gap-4 border-b border-gray-200 dark:border-gray-800">
          <div className="flex items-center gap-6">
            <button
              onClick={() => handleTabChange('tickets')}
              className={`py-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'tickets'
                  ? 'border-[#961A1C] text-[#961A1C] dark:text-[#e05557]'
                  : 'border-transparent text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'
              }`}
            >
              <span>Tickets</span>
            </button>

            <button
              onClick={() => handleTabChange('categories')}
              className={`py-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'categories'
                  ? 'border-[#961A1C] text-[#961A1C] dark:text-[#e05557]'
                  : 'border-transparent text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'
              }`}
            >
              <span>Categories ({categoriesList.length})</span>
            </button>

            <button
              onClick={() => handleTabChange('macros')}
              className={`py-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'macros'
                  ? 'border-[#961A1C] text-[#961A1C] dark:text-[#e05557]'
                  : 'border-transparent text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'
              }`}
            >
              <span>Canned replies ({macrosList.length})</span>
            </button>
          </div>
        </div>

        {/* ── TAB 1: TICKETS LEDGER ─────────────────────────────────────────── */}
        {activeTab === 'tickets' && (
          <div>
            {/* Filters Toolbar */}
            <div className="table-toolbar mb-3">
              
              {/* Search Box */}
              <div className="relative min-w-[220px] flex-1 max-w-sm">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" size={13} />
                <input
                  type="text"
                  placeholder="Search subject, customer, email, ticket #..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPageNumber(1);
                  }}
                  className="w-full pl-8 pr-3 py-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded text-xs text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#961A1C]"
                />
                {search && (
                  <button
                    onClick={() => setSearch('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>

              {/* Status Filter */}
              <Select
                size="small"
                value={statusFilter}
                onChange={(val: string) => {
                  if (val === 'All' || val === 'Open' || val === 'WaitingOnUs' || val === 'WaitingOnYou' || val === 'Resolved') {
                    setStatusFilter(val);
                  }
                  setPageNumber(1);
                }}
                className="w-36 text-xs"
                options={[
                  { value: 'All', label: 'All Statuses' },
                  { value: 'Open', label: 'Open' },
                  { value: 'WaitingOnUs', label: 'Waiting On Us' },
                  { value: 'WaitingOnYou', label: 'Waiting On Customer' },
                  { value: 'Resolved', label: 'Resolved' },
                ]}
              />

              <Select
                size="small"
                value={assignedAdminUserId || 'All'}
                onChange={(val) => {
                  setAssignedAdminUserId(val === 'All' ? '' : val);
                  setPageNumber(1);
                }}
                className="w-48 text-xs"
                options={[
                  { value: 'All', label: 'All assignees' },
                  ...adminUsers.map((admin) => ({
                    value: admin.id,
                    label: `${admin.firstName} ${admin.lastName}`.trim() || admin.email,
                  })),
                ]}
                loading={isLoadingAdmins}
                disabled={isAdminsError}
              />
              {isAdminsError && (
                <span role="alert" className="text-[11px] text-red-600">
                  Could not load assignees. Use Refresh to retry.
                </span>
              )}

              <label className="inline-flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
                <input
                  type="checkbox"
                  checked={overdueOnly}
                  onChange={(event) => {
                    setOverdueOnly(event.target.checked);
                    setPageNumber(1);
                  }}
                  className="rounded border-gray-300 text-[#961A1C] focus:ring-[#961A1C]"
                />
                Overdue only
              </label>

              {/* Reset Filters */}
              {(search || statusFilter !== 'All' || assignedAdminUserId || overdueOnly) && (
                <button
                  onClick={() => {
                    setSearch('');
                    setStatusFilter('All');
                    setAssignedAdminUserId('');
                    setOverdueOnly(false);
                    setPageNumber(1);
                  }}
                  className="text-[11px] text-gray-500 hover:text-[#961A1C] underline font-medium cursor-pointer"
                >
                  Reset filters
                </button>
              )}

            </div>

            {/* Tickets Table */}
            <div className="min-h-[340px]">
              {isFetchingCases ? (
                <div className="flex flex-col items-center justify-center py-20 gap-2.5 text-gray-400 font-mono text-xs">
                  <RefreshCw size={22} className="animate-spin text-[#961A1C]" />
                  <span>Loading support cases...</span>
                </div>
              ) : isCasesError ? (
                <div className="flex flex-col items-center justify-center py-16 px-6 gap-3 text-center">
                  <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/40 flex items-center justify-center">
                    <AlertCircle size={20} className="text-[#961A1C]" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                      Failed to load support tickets
                    </h4>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      Unable to retrieve support cases from the server.
                    </p>
                  </div>
                  <button
                    onClick={() => refetchCases()}
                    className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-950 hover:bg-gray-800 text-white rounded-md text-xs font-semibold shadow-2xs transition cursor-pointer"
                  >
                    <span>Retry Fetch</span>
                  </button>
                </div>
              ) : filteredCases.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 gap-2 text-gray-400 text-xs">
                  <MessageSquare size={32} className="opacity-25" />
                  <span className="font-medium text-gray-600 dark:text-gray-300">No support tickets found</span>
                  <span className="text-[11px] text-gray-400">All customer inquiries are addressed or filter matched no tickets</span>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="platform-table w-full text-left text-xs border-collapse">
                    <thead className="text-[11px] font-semibold text-gray-600 dark:text-gray-400 bg-gray-100/75 dark:bg-gray-800/80 font-mono">
                      <tr>
                        <th className="px-3 py-2 border-b min-w-[240px]">
                          Customer Profile
                        </th>
                        <th className="px-3 py-2 border-b min-w-[260px]">
                          Ticket Subject
                        </th>
                        <th className="px-3 py-2 text-center border-b whitespace-nowrap">
                          Priority
                        </th>
                        <th className="px-3 py-2 text-center border-b whitespace-nowrap">
                          Status
                        </th>
                        <th className="px-3 py-2 border-b whitespace-nowrap">
                          Assigned Agent
                        </th>
                        <th className="px-3 py-2 border-b whitespace-nowrap">
                          Updated
                        </th>
                        <th className="px-3 py-2 text-center border-b border-gray-200 dark:border-gray-700 whitespace-nowrap">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                      {filteredCases.map((ticket, idx) => {
                        return (
                          <tr
                            key={ticket.id || idx}
                            className="hover:bg-blue-50/20 dark:hover:bg-gray-800/40 transition-colors group"
                          >
                            <td className="min-w-[180px]">
                              <div className="font-medium text-gray-900 dark:text-white">{ticket.customerName || [customers.get(ticket.userId)?.firstName, customers.get(ticket.userId)?.lastName].filter(Boolean).join(' ') || 'Customer'}</div>
                              <div className="text-xs text-gray-500">{ticket.customerEmail || customers.get(ticket.userId)?.email || 'No email provided'}</div>
                            </td>
                            <td className="min-w-[220px]">
                              <button
                                onClick={() => ticket.id && router.push(`/dashboard/support/${ticket.id}`)}
                                disabled={!ticket.id}
                                className="block max-w-[260px] cursor-pointer truncate text-left font-medium text-gray-900 hover:text-[#961A1C] dark:text-white"
                                title={ticket.subject || ticket.caseNumber || 'Ticket details unavailable'}
                              >
                                {ticket.subject || ticket.caseNumber || 'Support case'}
                              </button>
                              <div className="text-xs text-gray-500">
                                {[ticket.ticketNumber || ticket.caseNumber || ticket.id?.slice(0, 8), ticket.categoryName || ticket.categoryCode || ticket.category].filter(Boolean).join(' · ')}
                              </div>
                            </td>
                            <td>
                              {ticket.priority ? (
                                <Pill tone={ticket.priority === 'Critical' ? 'bad' : ticket.priority === 'High' ? 'warn' : 'off'}>{ticket.priority}</Pill>
                              ) : '—'}
                            </td>
                            <td>
                              <Pill tone={ticket.status === 'Resolved' ? 'good' : ticket.status === 'WaitingOnUs' ? 'bad' : 'warn'}>
                                {waitingLabel(ticket.status)}
                              </Pill>
                            </td>
                            <td className="text-[13px]">
                              {ticket.assignedTo || ticket.assignedAdminUserId ? (
                                <span className="block max-w-[160px] truncate" title={ticket.assignedTo || ticket.assignedAdminUserId}>
                                  {ticket.assignedTo || adminUsers.find((admin) => admin.id === ticket.assignedAdminUserId)?.email || ticket.assignedAdminUserId}
                                </span>
                              ) : (
                                <span className="text-gray-400">Unassigned</span>
                              )}
                            </td>
                            <td className="whitespace-nowrap text-[13px] text-gray-600">
                              {ticket.updatedAt
                                ? new Date(ticket.updatedAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
                                : 'Recently'}
                            </td>

                            {/* Action */}
                            <td className="px-3 py-2 text-center align-middle border-b border-gray-200 dark:border-gray-800 whitespace-nowrap">
                              <button
                                onClick={() => ticket.id && router.push(`/dashboard/support/${ticket.id}`)}
                                disabled={!ticket.id}
                                title={!ticket.id ? 'The API did not return the case ID required to open details.' : 'View case details'}
                                className="btn-ink btn-ink--sm"
                              >
                                <span>Details</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Pagination Footer */}
            {!isFetchingCases && !isCasesError && filteredCases.length > 0 && (
              <div className="px-1 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-[13px]">
                <span className="text-[13px] text-gray-500 dark:text-gray-400">
                  Showing {(pageNumber - 1) * pageSize + 1}–
                  {Math.min(pageNumber * pageSize, totalCasesCount)} of {totalCasesCount} tickets
                </span>

                <Pagination
                  current={pageNumber}
                  pageSize={pageSize}
                  total={totalCasesCount}
                  onChange={(page, pSize) => {
                    setPageNumber(page);
                    setPageSize(pSize);
                  }}
                  showSizeChanger
                  pageSizeOptions={['10', '20', '50']}
                  size="small"
                />
              </div>
            )}
          </div>
        )}

        {/* ── TAB 2: CATEGORIES MANAGEMENT ──────────────────────────────────── */}
        {activeTab === 'categories' && (
          <div className="p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                  Support Issue Categories
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Manage categorized inquiry buckets for automatic queue routing
                </p>
              </div>
            </div>

            {categoriesList.length === 0 ? (
              <div className="py-16 text-center text-gray-400 text-xs">
                <Layers size={32} className="mx-auto mb-2 opacity-30" />
                <span>No support categories found. Click &quot;Add Category&quot; to create one.</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {categoriesList.map((cat) => (
                  <div
                    key={cat.id}
                    className="p-3.5 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-800/60 shadow-2xs flex flex-col justify-between hover:border-gray-300 dark:hover:border-gray-700 transition"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] uppercase font-bold text-[#961A1C] bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 px-2 py-0.5 rounded">
                          {cat.code}
                        </span>
                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded ${
                            cat.isActive !== false
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                              : 'bg-gray-100 text-gray-500 dark:bg-gray-800'
                          }`}
                        >
                          {cat.isActive !== false ? 'Active' : 'Hidden'}
                        </span>
                      </div>

                      <h4 className="font-semibold text-sm text-gray-900 dark:text-white mt-2">
                        {cat.title}
                      </h4>
                      {cat.description && (
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">
                          {cat.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-3 mt-3 border-t border-gray-100 dark:border-gray-800/80 text-xs text-gray-400">
                      <span className="font-mono text-[11px]">{cat.caseCount ?? 0} linked cases</span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            setEditingCategory(cat);
                            setCategoryForm({
                              code: cat.code,
                              title: cat.title,
                              description: cat.description || '',
                              isActive: cat.isActive ?? true,
                            });
                            setIsCategoryModalOpen(true);
                          }}
                          className="p-1 text-gray-500 hover:text-[#961A1C] rounded transition cursor-pointer"
                          title="Edit Category"
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          onClick={() => handleDeleteCategory(cat.id)}
                          className="p-1 text-gray-400 hover:text-red-600 rounded transition cursor-pointer"
                          title="Delete Category"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── TAB 3: CANNED MACROS ───────────────────────────────────────────── */}
        {activeTab === 'macros' && (
          <div className="p-4 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                Standard Support Macros
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Pre-approved canned response templates for rapid one-click customer resolution
              </p>
            </div>

            {macrosList.length === 0 ? (
              <div className="py-16 text-center text-gray-400 text-xs">
                <Sparkles size={32} className="mx-auto mb-2 opacity-30" />
                <span>No macros configured on the server.</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 max-w-4xl">
                {macrosList.map((macro) => (
                  <div
                    key={macro.id || macro.code}
                    className="p-4 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-800/60 shadow-2xs flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-semibold text-xs text-gray-900 dark:text-white">
                          {macro.title}
                        </h4>
                        <span className="font-mono text-[10px] bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 px-2 py-0.5 rounded">
                          {macro.code}
                        </span>
                      </div>
                      <div className="p-3 bg-gray-50 dark:bg-gray-900 rounded border border-gray-100 dark:border-gray-800 font-mono text-[11px] text-gray-600 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
                        {macro.body}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </div>

      {/* ── Support Category Modal ──────────────────────────────────────────── */}
      <Modal
        open={isCategoryModalOpen}
        onCancel={() => setIsCategoryModalOpen(false)}
        footer={null}
        width={440}
        centered
        destroyOnClose
      >
        <div className="py-2 text-left font-sans">
          <div className="flex items-center gap-3 pb-3 mb-4 border-b border-gray-100 dark:border-gray-800">
            <div className="w-10 h-10 rounded-lg bg-[#961A1C]/10 flex items-center justify-center shrink-0">
              <Layers size={20} className="text-[#961A1C]" />
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white">
                {editingCategory ? 'Edit Support Category' : 'Create Support Category'}
              </h3>
              <p className="text-xs text-gray-500">
                Define category routing for customer tickets
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveCategory} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Category Code *
              </label>
              <input
                type="text"
                required
                disabled={Boolean(editingCategory)}
                value={categoryForm.code}
                onChange={(e) => setCategoryForm({ ...categoryForm, code: e.target.value.toUpperCase() })}
                placeholder="e.g. WALLET_FUNDING"
                className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#961A1C] font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Title *
              </label>
              <input
                type="text"
                required
                value={categoryForm.title}
                onChange={(e) => setCategoryForm({ ...categoryForm, title: e.target.value })}
                placeholder="e.g. Wallet Funding & Deposits"
                className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#961A1C]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Description
              </label>
              <textarea
                rows={3}
                value={categoryForm.description}
                onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                placeholder="Briefly describe what this category handles..."
                className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#961A1C]"
              />
            </div>

            <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-lg">
              <div>
                <span className="text-xs font-semibold text-gray-900 dark:text-white block">Active Status</span>
                <span className="text-[11px] text-gray-400">Make this category visible in the client app</span>
              </div>
              <Switch
                checked={categoryForm.isActive}
                onChange={(checked) => setCategoryForm({ ...categoryForm, isActive: checked })}
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsCategoryModalOpen(false)}
                className="flex-1 py-2 px-4 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-800 dark:text-white font-semibold rounded-lg transition text-xs cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isCreatingCategory || isUpdatingCategory}
                className="flex-1 py-2 px-4 bg-gray-950 hover:bg-gray-800 text-white font-semibold rounded-lg transition text-xs disabled:opacity-60 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {isCreatingCategory || isUpdatingCategory ? 'Saving...' : 'Save Category'}
              </button>
            </div>
          </form>
        </div>
      </Modal>

    </div>
  );
}
