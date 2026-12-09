'use client';

import React, { useState } from 'react';
import { Table, message } from 'antd';
import type { TableColumnsType } from 'antd';

import {
  useDisableBiometricsMutation,
  useGetDevicesQuery,
  useGetLoginLogsQuery,
  useResetPasswordMutation,
  useResetPinMutation,
  useResetSecurityQuestionsMutation,
  useRevokeDeviceMutation,
  useUnlockLoginMutation,
} from '@/auth/services/retailApi';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { SectionCard } from '@/components/ui/SectionCard';
import { StatusChip } from '@/components/ui/StatusChip';
import { formatDateTime, humanizeEnum, yesNo } from '@/lib/labels';
import { errorMessage, useCustomer } from '../useCustomer';

/** Observed shapes: the typed interfaces in retailApi.ts predate the real responses. */
type Device = {
  id: string;
  deviceName?: string;
  manufacturer?: string;
  model?: string;
  platform?: string;
  osVersion?: string;
  appVersion?: string;
  ipAddress?: string;
  status?: string;
  lastActiveAt?: string;
};
type Login = {
  id: string;
  status?: string;
  isNewDevice?: boolean;
  deviceName?: string;
  platform?: string;
  ipAddress?: string;
  failureReason?: string | null;
  createdAt?: string;
};

type Confirm = { title: string; message: string; confirmText: string; danger?: boolean; run: () => Promise<unknown>; done: string };

const outline =
  'cursor-pointer rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200';

function loginTone(status?: string) {
  if (/success|complete/i.test(status ?? '')) return 'success' as const;
  if (/fail|denied|reject/i.test(status ?? '')) return 'danger' as const;
  return 'neutral' as const;
}

export function SecuritySection({ userId }: { userId: string }) {
  const { profile } = useCustomer(userId);
  const devicesQ = useGetDevicesQuery(userId);
  const logsQ = useGetLoginLogsQuery(userId);
  const [revoke] = useRevokeDeviceMutation();
  const [disableBio] = useDisableBiometricsMutation();
  const [resetQ] = useResetSecurityQuestionsMutation();
  const [resetPin] = useResetPinMutation();
  const [resetPassword] = useResetPasswordMutation();
  const [unlock] = useUnlockLoginMutation();
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, holder] = message.useMessage();

  const devices = (Array.isArray(devicesQ.data?.data) ? devicesQ.data?.data : []) as unknown as Device[];
  const logs = (Array.isArray(logsQ.data?.data) ? logsQ.data?.data : []) as unknown as Login[];

  const go = async () => {
    if (!confirm) return;
    setBusy(true);
    try {
      await confirm.run();
      toast.success(confirm.done);
      setConfirm(null);
    } catch (e) {
      toast.error(errorMessage(e) || 'That did not go through.');
    } finally {
      setBusy(false);
    }
  };

  const ask = (c: Confirm) => setConfirm(c);

  const deviceCols: TableColumnsType<Device> = [
    {
      title: 'Device',
      key: 'd',
      render: (_, d) => (
        <div>
          <div className="font-medium text-gray-900 dark:text-white">{d.deviceName || [d.manufacturer, d.model].filter(Boolean).join(' ') || 'Unknown device'}</div>
          <div className="text-xs text-gray-500">{[humanizeEnum(d.platform), d.osVersion, d.appVersion && `app ${d.appVersion}`].filter(Boolean).join(' · ')}</div>
        </div>
      ),
    },
    { title: 'IP address', key: 'ip', responsive: ['md'], render: (_, d) => <span className="font-mono text-xs">{d.ipAddress}</span> },
    { title: 'Last active', key: 'last', render: (_, d) => <span className="whitespace-nowrap text-gray-600">{formatDateTime(d.lastActiveAt)}</span> },
    {
      title: 'Status',
      key: 's',
      render: (_, d) => <StatusChip label={humanizeEnum(d.status) || 'Unknown'} tone={/active/i.test(d.status ?? '') ? 'success' : 'neutral'} />,
    },
    {
      title: <span className="sr-only">Actions</span>,
      key: 'a',
      align: 'right',
      render: (_, d) =>
        /revoked/i.test(d.status ?? '') ? null : (
          <button
            type="button"
            className="cursor-pointer text-sm font-medium text-red-700 hover:underline"
            onClick={() =>
              ask({
                title: 'Revoke this device?',
                message: `${d.deviceName || 'This device'} will be signed out and must sign in again.`,
                confirmText: 'Revoke device',
                danger: true,
                done: 'Device revoked.',
                run: () => revoke({ id: userId, deviceId: d.id }).unwrap(),
              })
            }
          >
            Revoke
          </button>
        ),
    },
  ];

  const logCols: TableColumnsType<Login> = [
    { title: 'When', key: 'w', render: (_, l) => <span className="whitespace-nowrap">{formatDateTime(l.createdAt)}</span> },
    {
      title: 'Result',
      key: 'r',
      render: (_, l) => (
        <div>
          <StatusChip label={humanizeEnum(l.status) || 'Unknown'} tone={loginTone(l.status)} />
          {l.failureReason && <div className="mt-0.5 text-xs text-gray-500">{l.failureReason}</div>}
        </div>
      ),
    },
    {
      title: 'Device',
      key: 'd',
      render: (_, l) => (
        <span>
          {l.deviceName || 'Unknown'}
          {l.isNewDevice && <span className="ml-2 rounded bg-amber-50 px-1.5 py-0.5 text-xs text-amber-800">New device</span>}
        </span>
      ),
    },
    { title: 'IP address', key: 'ip', responsive: ['md'], render: (_, l) => <span className="font-mono text-xs">{l.ipAddress}</span> },
  ];

  const bioLogin = profile?.biometricLoginEnabled;
  const bioTx = profile?.biometricForTransactionsEnabled;
  const questions = profile?.hasSecurityQuestionsConfigured;

  const row = 'flex flex-wrap items-center justify-between gap-3 py-3';

  return (
    <div className="space-y-5">
      {holder}
      <SectionCard title="Sign-in and credentials">
        <div className="divide-y divide-gray-100 dark:divide-gray-800">
          <div className={row}>
            <div>
              <div className="font-medium text-gray-900 dark:text-white">Biometric sign-in</div>
              <div className="text-sm text-gray-500">Sign-in: {yesNo(bioLogin)} · Transactions: {yesNo(bioTx)}</div>
            </div>
            <button
              type="button"
              disabled={!bioLogin && !bioTx}
              className={`${outline} disabled:cursor-not-allowed disabled:opacity-50`}
              onClick={() =>
                ask({
                  title: 'Turn off biometrics?',
                  message: 'Fingerprint and face sign-in stop working. The customer can set them up again in the app.',
                  confirmText: 'Turn off biometrics',
                  danger: true,
                  done: 'Biometrics turned off.',
                  run: () => disableBio(userId).unwrap(),
                })
              }
            >
              Turn off
            </button>
          </div>
          <div className={row}>
            <div>
              <div className="font-medium text-gray-900 dark:text-white">Security questions</div>
              <div className="text-sm text-gray-500">{questions ? 'Set up' : 'Not set up'}</div>
            </div>
            <button
              type="button"
              disabled={!questions}
              className={`${outline} disabled:cursor-not-allowed disabled:opacity-50`}
              onClick={() =>
                ask({
                  title: 'Reset security questions?',
                  message: 'The customer’s answers are removed and they must choose new questions next time they sign in.',
                  confirmText: 'Reset questions',
                  danger: true,
                  done: 'Security questions reset.',
                  run: () => resetQ(userId).unwrap(),
                })
              }
            >
              Reset
            </button>
          </div>
          <div className={row}>
            <div>
              <div className="font-medium text-gray-900 dark:text-white">Failed sign-in attempts</div>
              <div className="text-sm text-gray-500">{profile?.loginAttempts ?? 0} so far</div>
            </div>
            <button
              type="button"
              className={outline}
              onClick={() =>
                ask({
                  title: 'Clear failed sign-ins?',
                  message: 'The failed-attempt counter goes back to zero so the customer can try again.',
                  confirmText: 'Clear failed sign-ins',
                  done: 'Failed sign-ins cleared.',
                  run: () => unlock(userId).unwrap(),
                })
              }
            >
              Clear
            </button>
          </div>
          <div className={row}>
            <div>
              <div className="font-medium text-gray-900 dark:text-white">PIN and password</div>
              <div className="text-sm text-gray-500">Send the customer a new PIN or a password reset code.</div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                className={outline}
                onClick={() =>
                  ask({
                    title: 'Reset PIN?',
                    message: 'A new PIN is sent to the customer. Their current PIN stops working.',
                    confirmText: 'Reset PIN',
                    danger: true,
                    done: 'PIN reset and sent.',
                    run: () => resetPin(userId).unwrap(),
                  })
                }
              >
                Reset PIN
              </button>
              <button
                type="button"
                className={outline}
                onClick={() =>
                  ask({
                    title: 'Send password reset?',
                    message: `A one-time code to reset the password is sent to ${profile?.email || 'the customer'}.`,
                    confirmText: 'Send reset',
                    done: 'Password reset sent.',
                    run: () => resetPassword(userId).unwrap(),
                  })
                }
              >
                Reset password
              </button>
            </div>
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Devices" description="Phones and browsers this customer has signed in from.">
        {devicesQ.isError ? (
          <ErrorState compact title="Could not load devices" message={errorMessage(devicesQ.error)} onRetry={() => void devicesQ.refetch()} />
        ) : (
          <Table<Device>
            size="middle"
            rowKey="id"
            columns={deviceCols}
            dataSource={devices}
            loading={devicesQ.isLoading}
            pagination={false}
            scroll={{ x: 'max-content' }}
            locale={{ emptyText: <EmptyState title="No devices" description="This customer has not signed in from any device." /> }}
          />
        )}
      </SectionCard>

      <SectionCard title="Sign-in history" description={logs.length ? `${logs.length.toLocaleString('en-NG')} sign-ins, newest first.` : undefined}>
        {logsQ.isError ? (
          <ErrorState compact title="Could not load sign-in history" message={errorMessage(logsQ.error)} onRetry={() => void logsQ.refetch()} />
        ) : (
          <Table<Login>
            size="middle"
            rowKey="id"
            columns={logCols}
            dataSource={[...logs].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))}
            loading={logsQ.isLoading}
            pagination={{ pageSize: 10, showSizeChanger: false, hideOnSinglePage: true }}
            scroll={{ x: 'max-content' }}
            locale={{ emptyText: <EmptyState title="No sign-ins yet" description="Nothing has been recorded for this customer." /> }}
          />
        )}
      </SectionCard>

      <ConfirmDialog
        open={confirm !== null}
        title={confirm?.title ?? ''}
        message={confirm?.message ?? ''}
        confirmText={confirm?.confirmText ?? 'Confirm'}
        danger={confirm?.danger}
        loading={busy}
        onConfirm={go}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}
