'use client';

import React, { useState } from 'react';
import { message } from 'antd';

import {
  useApproveKycDocumentMutation,
  useGetRetailUserKycQuery,
  useLazyGetKycDocumentByIdQuery,
  useRejectKycDocumentMutation,
} from '@/auth/services/retailApi';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ErrorState } from '@/components/ui/ErrorState';
import { MediaPreview } from '@/components/ui/MediaPreview';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatusChip } from '@/components/ui/StatusChip';
import { formatDateTime, kycStatusLabel } from '@/lib/labels';
import { errorMessage, isNotFound } from '@/lib/apiError';
import { ReasonDialog } from './ReasonDialog';

export type KycDoc = {
  id: string;
  documentType?: string;
  documentTypeDescription?: string;
  documentMimeType?: string;
  status?: string;
  kycPoints?: number;
  remarks?: string | null;
  createdAt?: string;
};

export function dataUri(base64: string | undefined, mime: string | undefined): string | undefined {
  if (!base64) return undefined;
  if (/^(data:|https?:)/.test(base64)) return base64;
  return `data:${mime || 'application/octet-stream'};base64,${base64}`;
}

export function KycDocuments({ userId }: { userId: string }) {
  const kycQ = useGetRetailUserKycQuery(userId);
  const docs = ((kycQ.data?.data as { documents?: KycDoc[] } | undefined)?.documents ?? []) as KycDoc[];
  const [openId, setOpenId] = useState<string | null>(null);
  const [src, setSrc] = useState<{ id: string; uri?: string; error?: string } | null>(null);
  const [fetchDoc, { isFetching }] = useLazyGetKycDocumentByIdQuery();
  const [approve, { isLoading: approving }] = useApproveKycDocumentMutation();
  const [reject, { isLoading: rejecting }] = useRejectKycDocumentMutation();
  const [action, setAction] = useState<{ kind: 'approve' | 'reject'; doc: KycDoc } | null>(null);
  const [toast, holder] = message.useMessage();

  const toggle = async (d: KycDoc) => {
    if (openId === d.id) return setOpenId(null);
    setOpenId(d.id);
    setSrc(null);
    try {
      const res = await fetchDoc({ id: userId, documentId: d.id }).unwrap();
      const b64 = (res.data as { documentBase64?: string } | undefined)?.documentBase64;
      setSrc({ id: d.id, uri: dataUri(b64, d.documentMimeType) });
    } catch (e) {
      setSrc({ id: d.id, error: errorMessage(e) });
    }
  };

  const done = (text: string) => {
    toast.success(text);
    setAction(null);
  };

  return (
    <SectionCard title="Documents" description="What the customer uploaded. Open one to check it before you approve it.">
      {holder}
      {kycQ.isError && isNotFound(kycQ.error) ? (
        <p className="text-sm text-gray-500">No documents, because this customer has not started KYC.</p>
      ) : kycQ.isError ? (
        <ErrorState compact title="Could not load documents" message={errorMessage(kycQ.error)} onRetry={() => void kycQ.refetch()} />
      ) : docs.length === 0 ? (
        <p className="text-sm text-gray-500">{kycQ.isLoading ? 'Loading…' : 'No documents uploaded.'}</p>
      ) : (
        <ul className="divide-y divide-gray-100 dark:divide-gray-800">
          {docs.map((d) => {
            const s = kycStatusLabel(d.status);
            const open = openId === d.id;
            return (
              <li key={d.id} className="py-3">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-gray-900 dark:text-white">{d.documentTypeDescription || 'Document'}</div>
                    <div className="text-xs text-gray-500">
                      Uploaded {formatDateTime(d.createdAt)}
                      {d.remarks ? ` · ${d.remarks}` : ''}
                    </div>
                  </div>
                  <StatusChip label={s.label} tone={s.tone} />
                  <button type="button" onClick={() => void toggle(d)} className="cursor-pointer text-sm font-medium text-[#961A1C] hover:underline">
                    {open ? 'Hide' : 'View'}
                  </button>
                  {d.status === 'Pending' && (
                    <>
                      <button type="button" onClick={() => setAction({ kind: 'approve', doc: d })} className="cursor-pointer rounded-md border border-emerald-300 px-2.5 py-1 text-sm font-medium text-emerald-700 hover:bg-emerald-50">
                        Approve
                      </button>
                      <button type="button" onClick={() => setAction({ kind: 'reject', doc: d })} className="cursor-pointer rounded-md border border-red-300 px-2.5 py-1 text-sm font-medium text-red-700 hover:bg-red-50">
                        Reject
                      </button>
                    </>
                  )}
                </div>
                {open && (
                  <div className="mt-3 rounded-lg bg-gray-50 p-3 dark:bg-gray-800/50">
                    {isFetching && src?.id !== d.id ? (
                      <p className="text-sm text-gray-500">Loading document…</p>
                    ) : src?.error ? (
                      <ErrorState compact title="Could not open this document" message={src.error} />
                    ) : (
                      <MediaPreview src={src?.uri} mimeType={d.documentMimeType} alt={d.documentTypeDescription || 'KYC document'} />
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={action?.kind === 'approve'}
        title={`Approve ${action?.doc.documentTypeDescription ?? 'document'}?`}
        message="Mark this document as verified. This is recorded against your name."
        confirmText="Approve document"
        loading={approving}
        onCancel={() => setAction(null)}
        onConfirm={async () => {
          try {
            await approve({ id: userId, documentId: action!.doc.id }).unwrap();
            done('Document approved.');
          } catch (e) {
            toast.error(errorMessage(e) || 'Could not approve the document.');
          }
        }}
      />
      <ReasonDialog
        open={action?.kind === 'reject'}
        title={`Reject ${action?.doc.documentTypeDescription ?? 'document'}?`}
        message="The customer will need to upload this document again."
        confirmText="Reject document"
        loading={rejecting}
        onCancel={() => setAction(null)}
        onSubmit={async (remarks) => {
          try {
            await reject({ id: userId, documentId: action!.doc.id, body: { remarks } }).unwrap();
            done('Document rejected.');
          } catch (e) {
            toast.error(errorMessage(e) || 'Could not reject the document.');
          }
        }}
      />
    </SectionCard>
  );
}
