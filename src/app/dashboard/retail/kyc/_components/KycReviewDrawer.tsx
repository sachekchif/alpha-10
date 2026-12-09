'use client';

import React from 'react';
import Link from 'next/link';
import { Drawer } from 'antd';

import type { PendingKycItem } from '@/auth/services/retailApi';
import { KycDecision } from '@/components/kyc/KycDecision';
import { KycDocuments } from '@/components/kyc/KycDocuments';
import { Field, FieldGrid } from '@/components/ui/FieldGrid';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatusChip } from '@/components/ui/StatusChip';
import { formatDate, formatDateTime, fullName, humanizeEnum, kycStatusLabel, waitingLabel } from '@/lib/labels';
import { maskBvn } from '@/lib/mask';
import { itemUserId } from './queue';

export function KycReviewDrawer({ item, onClose }: { item: PendingKycItem | null; onClose: () => void }) {
  const p = item?.profile;
  const k = item?.kyc;
  const userId = item ? itemUserId(item) : '';
  const s = kycStatusLabel(k?.status);

  return (
    <Drawer
      open={!!item}
      onClose={onClose}
      size={680}
      destroyOnHidden
      title={item ? fullName(p) : ''}
      extra={item && <div className="flex gap-2"><KycDecision userId={userId} status={k?.status} onDone={onClose} /></div>}
    >
      {item && (
        <div className="space-y-5">
          <SectionCard title="Submission" description={`Waiting ${waitingLabel(k?.dateCreated)}`}>
            <FieldGrid columns={2}>
              <Field label="Status" value={<StatusChip label={s.label} tone={s.tone} />} />
              <Field label="KYC level" value={k?.kycLevel !== undefined ? `Level ${k.kycLevel}` : undefined} />
              <Field label="Submitted" value={formatDateTime(k?.dateCreated)} />
              <Field label="Email" value={p?.email} />
              <Field label="Phone" value={p?.phoneNumber} />
              <Field label="BVN" value={maskBvn(p?.bvn)} mono />
              <Field label="Date of birth" value={p?.dateOfBirth ? formatDate(p.dateOfBirth) : undefined} />
              <Field label="Occupation" value={k?.occupation} />
              <Field label="Source of funds" value={humanizeEnum((k as { sourceOfFunds?: string } | undefined)?.sourceOfFunds) || undefined} />
              <Field label="Bank" value={k?.bankName} />
            </FieldGrid>
            <Link href={`/dashboard/retail/customers/${userId}?section=identity`} className="mt-4 inline-block text-sm font-medium text-[#961A1C] hover:underline">
              Open full customer record
            </Link>
          </SectionCard>
          <KycDocuments userId={userId} />
        </div>
      )}
    </Drawer>
  );
}
