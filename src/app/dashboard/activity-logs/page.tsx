'use client';

import { Hero } from '@/components/ui/Hero';
import { Pager } from '@/components/ui/Pager';
import { Pill } from '@/components/ui/Record';
import React, { useState } from 'react';
import { useGetAuditTrailQuery, type AuditTrailEntry } from '@/auth/services/adminApi';
import { Select, Dropdown } from 'antd';
import { Search, User, AlertCircle, FileText, X, Copy, Check, MoreVertical, Activity, Clock, Users, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { TableSkeletonRows, TableSkeletonCol } from '@/components/TableSkeleton';

const ACTIVITY_LOGS_SKELETON_COLS: TableSkeletonCol[] = [
  { type: 'text', width: 'w-24' },
  { type: 'avatar', width: 'w-28' },
  { type: 'text', width: 'w-20' },
  { type: 'badge', align: 'center', width: 'w-16' },
  { type: 'text', width: 'w-20' },
  { type: 'text', width: 'w-48' },
  { type: 'actions', align: 'right', stickyRight: true, width: 'w-16' },
];

export default function ActivityLogsPage() {
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [referenceId, setReferenceId] = useState('');
  const [moduleFilter, setModuleFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [selectedEvent, setSelectedEvent] = useState<AuditTrailEntry | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (text: string, type: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(type);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const { data: response, isLoading, isError, refetch } = useGetAuditTrailQuery({
    pageNumber: page,
    pageSize,
    referenceId: referenceId || undefined,
    module: moduleFilter || undefined,
    action: actionFilter || undefined,
  });

  const auditEvents = response?.data?.items || response?.data?.data || [];
  const totalCount = response?.data?.totalCount || 0;

  const modules = [
    'AdminUser', 'RetailKyc', 'CorporateOnboard', 'InvestmentEducation',
    'MutualFundContent', 'PortfolioSettings', 'CashInflowGLs', 'FundingAccountGls',
    'SystemConfig', 'Learn', 'Support', 'PepReview', 'Permissions',
  ];

  const actions = ['Initiated', 'Approved', 'Rejected', 'Created', 'Updated', 'Deleted'];

  const moduleOptions = [
    { value: '', label: 'All Modules' },
    ...modules.map(m => ({ value: m, label: m.replace(/([A-Z])/g, ' $1').trim() }))
  ];

  const actionOptions = [
    { value: '', label: 'All Actions' },
    ...actions.map(a => ({ value: a, label: a }))
  ];

  const actionTone = (action: string) => {
    const a = action?.toLowerCase();
    if (a === 'approved' || a === 'created' || a === 'success') return 'good' as const;
    if (a === 'rejected' || a === 'deleted') return 'bad' as const;
    if (a === 'updated' || a === 'initiated' || a === 'requested') return 'warn' as const;
    return 'off' as const;
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  const handleClearFilters = () => {
    setModuleFilter('');
    setActionFilter('');
    setReferenceId('');
    setPage(1);
  };

  return (
    <div className="w-full pb-12">
      <Hero
        title="Activity Logs"
        subtitle="Every administrative action and system event, newest first."
        loading={isLoading}
        error={isError}
        actions={
          <>
            <button type="button" onClick={() => void refetch()} disabled={isLoading} className="btn-quiet">
              <RefreshCw size={13} className={isLoading ? 'animate-spin' : ''} /> Refresh
            </button>
          </>
        }
        stats={[
          { label: 'Audit records', value: totalCount.toLocaleString(), hint: 'Everything recorded so far', icon: <Activity size={18} /> },
          { label: 'Latest action', value: auditEvents[0] ? formatDate(auditEvents[0].createdAt || auditEvents[0].timestamp).split(',')[0] : 'None', hint: 'Most recent entry shown', icon: <Clock size={18} /> },
          { label: 'People on this page', value: new Set(auditEvents.map((e) => e.performedByName || 'Unknown')).size, hint: 'Staff behind these entries', icon: <Users size={18} /> },
        ]}
      />

      <div className="flex flex-col">

        {/* Always-Visible Filter Toolbar */}
        <div className="table-toolbar mb-3">
          <div className="flex flex-wrap items-center gap-2 flex-1">
            {/* Search by Reference ID */}
            <div className="relative min-w-[200px] max-w-xs flex-1">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
              <input
                type="text"
                placeholder="Filter by Reference ID..."
                value={referenceId}
                onChange={(e) => {
                  setReferenceId(e.target.value);
                  setPage(1);
                }}
                className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded text-xs text-gray-900 dark:text-white focus:outline-none focus:border-[#961A1C] transition-colors"
              />
            </div>

            {/* Module Filter (Ant Design Select) */}
            <div className="w-44">
              <Select
                value={moduleFilter || ''}
                onChange={(val) => { setModuleFilter(val); setPage(1); }}
                options={moduleOptions}
                size="small"
                className="w-full text-xs"
                popupMatchSelectWidth={false}
              />
            </div>

            {/* Action Filter (Ant Design Select) */}
            <div className="w-36">
              <Select
                value={actionFilter || ''}
                onChange={(val) => { setActionFilter(val); setPage(1); }}
                options={actionOptions}
                size="small"
                className="w-full text-xs"
                popupMatchSelectWidth={false}
              />
            </div>

            {/* Clear Filters Button */}
            {(moduleFilter || actionFilter || referenceId) && (
              <button 
                onClick={handleClearFilters}
                className="px-2 py-1 text-xs text-gray-500 hover:text-[#961A1C] flex items-center gap-1 transition-colors"
                title="Reset filters"
              >
                <X size={13} />
                Reset
              </button>
            )}
          </div>

        </div>

        {/* Table Content */}
        {isError ? (
          <div className="p-10 flex flex-col items-center justify-center text-center">
            <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mb-3">
              <AlertCircle size={24} className="text-red-500" />
            </div>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-1">Failed to load activity logs</h3>
            <button onClick={() => refetch()} className="mt-3 px-3 py-1.5 bg-gray-950 text-white rounded text-xs font-medium hover:bg-gray-800 transition-colors cursor-pointer">
              Try Again
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="platform-table w-full text-left text-xs border-collapse">
              <thead className="text-[11px] font-semibold text-gray-600 dark:text-gray-400 bg-gray-100/75 dark:bg-gray-800/80 font-mono">
                <tr>
                  <th className="px-3 py-2 border-b whitespace-nowrap">Timestamp</th>
                  <th className="px-3 py-2 border-b whitespace-nowrap">Actor</th>
                  <th className="px-3 py-2 border-b whitespace-nowrap">Module</th>
                  <th className="px-3 py-2 border-b whitespace-nowrap">Action</th>
                  <th className="px-3 py-2 border-b whitespace-nowrap">Reference ID</th>
                  <th className="px-3 py-2 border-b w-full">Action Details</th>
                  <th className="px-3 py-2 w-16 text-right border-b border-gray-200 dark:border-gray-700 sticky right-0 bg-gray-100 dark:bg-gray-800 z-10 shadow-[-3px_0_6px_-2px_rgba(0,0,0,0.06)]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-800 font-sans">
                {isLoading ? (
                  <TableSkeletonRows rows={8} columns={ACTIVITY_LOGS_SKELETON_COLS} />
                ) : auditEvents.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-12 text-center">
                      <div className="w-12 h-12 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-3 border border-gray-200 dark:border-gray-700">
                        <FileText size={24} className="text-gray-400" />
                      </div>
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-1">No audit records found</h3>
                      <p className="text-xs text-gray-500">Try adjusting your filters or search query.</p>
                    </td>
                  </tr>
                ) : (
                  auditEvents.map((event, index) => (
                  <tr key={event.id || index} className="hover:bg-blue-50/20 dark:hover:bg-gray-800/40 transition-colors group">
                    <td className="whitespace-nowrap text-[13px] text-gray-600">{formatDate(event.createdAt || event.timestamp)}</td>
                    <td className="whitespace-nowrap">
                      <div className="font-medium text-gray-900 dark:text-gray-100">{event.performedByName || 'Unknown'}</div>
                      <div className="text-xs text-gray-500">{event.performedByRole || event.performedByEmail}</div>
                    </td>
                    <td className="whitespace-nowrap text-[13px]">{event.module?.replace(/([A-Z])/g, ' $1').trim() || 'System'}</td>
                    <td className="whitespace-nowrap">
                      <Pill tone={actionTone(event.action)}>{event.action}</Pill>
                    </td>
                    <td className="max-w-[130px] truncate text-[13px] text-gray-500" title={event.referenceId}>{event.referenceId || '—'}</td>
                    <td className="min-w-[200px] text-[13px] text-gray-700 dark:text-gray-300" title={event.description}>{event.description || '—'}</td>
                    <td className="px-3 py-2 align-middle border-b border-gray-200 dark:border-gray-800 text-right whitespace-nowrap sticky right-0 bg-white dark:bg-gray-900 z-10 group-hover:bg-gray-50 dark:group-hover:bg-gray-850 shadow-[-3px_0_6px_-2px_rgba(0,0,0,0.06)]">
                      <div className="flex items-center justify-end gap-1.5">
                        <button 
                          onClick={() => setSelectedEvent(event)}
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
                                icon: <FileText size={13} />,
                                onClick: () => setSelectedEvent(event),
                              },
                              ...(event.referenceId ? [{
                                key: 'copy-ref',
                                label: 'Copy Reference ID',
                                icon: <Copy size={13} />,
                                onClick: () => handleCopy(event.referenceId!, 'ref'),
                              }] : []),
                              ...(event.id ? [{
                                key: 'copy-id',
                                label: 'Copy Event ID',
                                icon: <Copy size={13} />,
                                onClick: () => handleCopy(event.id!, 'id'),
                              }] : []),
                            ],
                          }}
                          trigger={['click']}
                          placement="bottomRight"
                        >
                          <button 
                            className="p-1 rounded text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                            title="More options"
                          >
                            <MoreVertical size={13} />
                          </button>
                        </Dropdown>
                      </div>
                    </td>
                  </tr>
                )))}
              </tbody>
            </table>
          </div>
        )}

        {!isLoading && !isError && totalCount > 0 && <Pager page={page} pageSize={pageSize} total={totalCount} onChange={setPage} />}
      </div>

      {/* Details Drawer Overlay */}
      <AnimatePresence>
        {selectedEvent && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }} 
              onClick={() => setSelectedEvent(null)}
              className="absolute inset-0 bg-black/30 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ x: '100%' }} 
              animate={{ x: 0 }} 
              exit={{ x: '100%' }} 
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="relative w-full max-w-md h-full bg-white dark:bg-gray-900 border-l border-gray-200 dark:border-gray-800 shadow-2xl flex flex-col"
            >
              <div className="flex items-center justify-between p-5 border-b border-gray-200 dark:border-gray-800">
                <h3 className="font-bold text-lg text-gray-900 dark:text-white">Activity Details</h3>
                <button onClick={() => setSelectedEvent(null)} className="p-1.5 text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-lg transition-colors bg-gray-100 dark:bg-gray-800">
                  <X size={18} />
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-6">
                <div>
                  <label className="text-[11px] font-bold text-gray-400 mb-1 block">Date & Time</label>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{formatDate(selectedEvent.createdAt || selectedEvent.timestamp)}</p>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-gray-400 mb-2 block">Actor</label>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center overflow-hidden">
                      {selectedEvent.performedByName ? (
                        <span className="font-bold text-gray-500 text-sm uppercase">
                          {selectedEvent.performedByName.charAt(0)}
                        </span>
                      ) : (
                        <User size={18} className="text-gray-500" />
                      )}
                    </div>
                    <div>
                      <p className="font-bold text-gray-900 dark:text-white">{selectedEvent.performedByName || 'Unknown User'}</p>
                      {(selectedEvent.performedByEmail || selectedEvent.performedByRole) && (
                        <p className="text-xs text-gray-500">{selectedEvent.performedByEmail || selectedEvent.performedByRole}</p>
                      )}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-gray-400 mb-1.5 block">Module & Action</label>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-blue-600 dark:text-blue-400">
                      {selectedEvent.module?.replace(/([A-Z])/g, ' $1').trim() || 'System'}
                    </span>
                    <span className="text-gray-300 dark:text-gray-700">•</span>
                    <Pill tone={actionTone(selectedEvent.action)}>
                      {selectedEvent.action}
                    </Pill>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-gray-400 mb-1.5 block">Description</label>
                  <p className="text-sm text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 p-3.5 rounded-lg leading-relaxed border border-gray-100 dark:border-gray-700/50">
                    {selectedEvent.description || 'No additional details provided.'}
                  </p>
                </div>

                <div className="flex flex-col gap-4 mt-2">
                  <div>
                    <label className="text-[11px] font-bold text-gray-400 mb-1.5 block">Event ID</label>
                    <div className="flex items-center justify-between bg-gray-50 dark:bg-gray-800 p-2.5 rounded-lg border border-gray-100 dark:border-gray-700">
                      <span className="font-mono text-xs text-gray-600 dark:text-gray-300 truncate mr-2">{selectedEvent.id || 'N/A'}</span>
                      {selectedEvent.id && (
                        <button onClick={() => handleCopy(selectedEvent.id, 'id')} className="p-1.5 text-gray-400 hover:text-[#961A1C] transition-colors bg-white dark:bg-gray-900 shadow-sm rounded-md border border-gray-200 dark:border-gray-700 shrink-0">
                          {copiedId === 'id' ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                        </button>
                      )}
                    </div>
                  </div>
                  
                  {selectedEvent.referenceId && (
                    <div>
                      <label className="text-[11px] font-bold text-gray-400 mb-1.5 block">Reference ID</label>
                      <div className="flex items-center justify-between bg-gray-50 dark:bg-gray-800 p-2.5 rounded-lg border border-gray-100 dark:border-gray-700">
                        <span className="font-mono text-xs text-gray-600 dark:text-gray-300 truncate mr-2">{selectedEvent.referenceId}</span>
                        <button onClick={() => selectedEvent.referenceId && handleCopy(selectedEvent.referenceId, 'ref')} className="p-1.5 text-gray-400 hover:text-[#961A1C] transition-colors bg-white dark:bg-gray-900 shadow-sm rounded-md border border-gray-200 dark:border-gray-700 shrink-0">
                          {copiedId === 'ref' ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
