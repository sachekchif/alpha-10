'use client';

import React from 'react';

import {
  useGetIdentityValidationQuery,
  useGetRetailUserKycQuery,
} from '@/auth/services/retailApi';
import { ErrorState } from '@/components/ui/ErrorState';
import { Field, FieldGrid } from '@/components/ui/FieldGrid';
import { MediaPreview } from '@/components/ui/MediaPreview';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatusChip } from '@/components/ui/StatusChip';
import { formatDate, formatDateTime, formatNaira, humanizeEnum, kycStatusLabel, riskLabel } from '@/lib/labels';
import { maskBvn } from '@/lib/mask';
import { errorMessage, isNotFound } from '../useCustomer';
import { dataUri, KycDocuments } from '@/components/kyc/KycDocuments';
import { KycDecision } from '@/components/kyc/KycDecision';

type Kyc = Record<string, string | number | null | undefined>;
type Kin = Record<string, string | null | undefined>;

const addr = (o: Record<string, unknown>, p: string) =>
  [o[`${p}Street`], o[`${p}City`], o[`${p}State`], o[`${p}Country`]].filter(Boolean).join(', ') || undefined;

function KycProfileCard({ userId }: { userId: string }) {
  const q = useGetRetailUserKycQuery(userId);
  const kyc = (q.data?.data as { kyc?: Kyc } | undefined)?.kyc;
  const s = kycStatusLabel(kyc?.status as string | undefined);
  const risk = riskLabel(kyc?.customerRiskCategory as string | undefined);

  if (q.isError && isNotFound(q.error)) {
    return (
      <SectionCard title="KYC profile">
        <p className="text-sm text-gray-500">This customer has not submitted KYC yet.</p>
      </SectionCard>
    );
  }

  return (
    <SectionCard
      title="KYC profile"
      actions={<KycDecision userId={userId} status={kyc?.status as string | undefined} />}
    >
      {q.isError ? (
        <ErrorState compact title="Could not load the KYC profile" message={errorMessage(q.error)} onRetry={() => void q.refetch()} />
      ) : (
        <FieldGrid columns={3}>
          <Field label="Status" value={kyc ? <StatusChip label={s.label} tone={s.tone} /> : undefined} unavailable={q.isLoading} />
          <Field label="KYC level" value={kyc?.kycLevel !== undefined && kyc?.kycLevel !== null ? `Level ${kyc.kycLevel}` : undefined} />
          <Field label="AML risk category" value={kyc ? <StatusChip label={risk.label} tone={risk.tone} /> : undefined} />
          <Field label="Nationality" value={kyc?.nationality as string} />
          <Field label="Marital status" value={humanizeEnum(kyc?.maritalStatus as string) || undefined} />
          <Field label="State of origin" value={kyc?.stateOfOrigin as string} />
          <Field label="Occupation" value={kyc?.occupation as string} />
          <Field label="Employer" value={kyc?.employerName as string} />
          <Field label="Job title" value={kyc?.employmentJobTitle as string} />
          <Field label="Annual income" value={kyc?.estimatedAnnualIncome ? formatNaira(kyc.estimatedAnnualIncome as number) : undefined} />
          <Field label="Source of funds" value={humanizeEnum(kyc?.sourceOfFunds as string) || undefined} />
          <Field label="Source of income" value={humanizeEnum(kyc?.sourceOfIncome as string) || undefined} />
          <Field label="Residential address" value={kyc ? addr(kyc, 'address') : undefined} />
          <Field label="Bank" value={kyc?.bankName as string} />
          <Field label="Bank account" value={kyc?.bankAccountNumber ? `${kyc.bankAccountNumber}${kyc.bankAccountName ? ` · ${kyc.bankAccountName}` : ''}` : undefined} />
          <Field label="Reviewer remarks" value={kyc?.remarks as string} />
          <Field label="Submitted" value={formatDateTime(kyc?.dateCreated as string)} />
          <Field label="Last updated" value={formatDateTime(kyc?.dateUpdated as string)} />
        </FieldGrid>
      )}
    </SectionCard>
  );
}

function NextOfKinCard({ userId }: { userId: string }) {
  const q = useGetRetailUserKycQuery(userId);
  const kin = ((q.data?.data as { nextOfKin?: Kin[] } | undefined)?.nextOfKin ?? []) as Kin[];
  return (
    <SectionCard title="Next of kin">
      {q.isError && !isNotFound(q.error) ? (
        <ErrorState compact title="Could not load next of kin" message={errorMessage(q.error)} onRetry={() => void q.refetch()} />
      ) : kin.length === 0 ? (
        <p className="text-sm text-gray-500">{q.isLoading ? 'Loading…' : 'No next of kin on record.'}</p>
      ) : (
        <div className="space-y-4">
          {kin.map((k, i) => (
            <FieldGrid key={k.id ?? i} columns={3}>
              <Field label="Name" value={[k.title, k.firstName, k.otherNames, k.lastName].filter(Boolean).join(' ')} />
              <Field label="Relationship" value={humanizeEnum(k.relationship) || undefined} />
              <Field label="Gender" value={humanizeEnum(k.gender) || undefined} />
              <Field label="Phone" value={k.phoneNumber} />
              <Field label="Email" value={k.emailAddress} />
              <Field label="Address" value={addr(k, 'address')} />
            </FieldGrid>
          ))}
        </div>
      )}
    </SectionCard>
  );
}

type Validation = {
  type?: string;
  number?: string;
  isValid?: boolean;
  status?: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  dateOfBirth?: string;
  gender?: string;
  phoneNumber?: string;
  photo?: string;
  identificationDocumentUrl?: string | null;
};

function ValidationCard({ userId }: { userId: string }) {
  const q = useGetIdentityValidationQuery(userId);
  const v = q.data?.data as Validation | undefined;
  if (q.isError && isNotFound(q.error)) {
    return (
      <SectionCard title="Identity check">
        <p className="text-sm text-gray-500">No identity check has been run for this customer.</p>
      </SectionCard>
    );
  }
  return (
    <SectionCard title="Identity check" description="The result of checking the customer's BVN or NIN with the issuing authority.">
      {q.isError ? (
        <ErrorState compact title="Could not load the identity check" message={errorMessage(q.error)} onRetry={() => void q.refetch()} />
      ) : (
        <div className="flex flex-wrap gap-6">
          {v?.photo && (
            <MediaPreview src={dataUri(v.photo, 'image/jpeg')} mimeType="image/jpeg" alt="Photo held by the identity authority" className="!max-h-40" />
          )}
          <div className="min-w-0 flex-1">
            <FieldGrid columns={3}>
              <Field label="Result" value={v ? <StatusChip label={v.isValid ? 'Matched' : 'Not matched'} tone={v.isValid ? 'success' : 'danger'} /> : undefined} unavailable={q.isLoading} />
              <Field label="Checked with" value={v?.type ? v.type.toUpperCase() : undefined} />
              <Field label="Number" value={v?.number ? maskBvn(v.number) : undefined} mono />
              <Field label="Name on record" value={[v?.firstName, v?.middleName, v?.lastName].filter(Boolean).join(' ')} />
              <Field label="Date of birth" value={v?.dateOfBirth ? formatDate(v.dateOfBirth) : undefined} />
              <Field label="Gender" value={humanizeEnum(v?.gender) || undefined} />
              <Field label="Phone" value={v?.phoneNumber} />
            </FieldGrid>
          </div>
        </div>
      )}
    </SectionCard>
  );
}

export function IdentitySection({ userId }: { userId: string }) {
  return (
    <div className="space-y-5">
      <KycProfileCard userId={userId} />
      <KycDocuments userId={userId} />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <ValidationCard userId={userId} />
        <NextOfKinCard userId={userId} />
      </div>
    </div>
  );
}
