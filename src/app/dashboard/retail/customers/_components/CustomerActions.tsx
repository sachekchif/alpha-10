'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Dropdown, message, type MenuProps } from 'antd';
import { ExternalLink, KeyRound, Lock, MoreVertical, ShieldAlert, Unlock, UserCheck, UserX } from 'lucide-react';

import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { fullName } from '@/lib/labels';
import {
  useActivateUserMutation,
  useBlockUserMutation,
  useResetPasswordMutation,
  useResetPinMutation,
  useSuspendUserMutation,
  useUnlockLoginMutation,
  type RetailUser,
} from '@/auth/services/retailApi';

type ActionKey = 'suspend' | 'activate' | 'block' | 'unlock' | 'reset-pin' | 'reset-password';

type ActionCopy = { title: string; message: (name: string, c: RetailUser) => string; confirmText: string; done: string; danger?: boolean };

const COPY: Record<ActionKey, ActionCopy> = {
  suspend: {
    title: 'Suspend account',
    message: (n) => `${n} will no longer be able to sign in until the account is activated again.`,
    confirmText: 'Suspend account',
    done: 'Account suspended.',
    danger: true,
  },
  activate: {
    title: 'Activate account',
    message: (n) => `${n} will be able to sign in again.`,
    confirmText: 'Activate account',
    done: 'Account activated.',
  },
  block: {
    title: 'Block or unblock account',
    message: (n) =>
      `This switches the blocked state of ${n}'s account: a blocked account becomes unblocked, and an unblocked one becomes blocked.`,
    confirmText: 'Switch blocked state',
    done: 'Blocked state switched.',
    danger: true,
  },
  unlock: {
    title: 'Clear failed logins',
    message: (n) => `Failed sign-in attempts for ${n} will be reset so they can try again.`,
    confirmText: 'Clear failed logins',
    done: 'Failed logins cleared.',
  },
  'reset-pin': {
    title: 'Reset PIN',
    message: (n) => `A new PIN will be generated and sent to ${n}. Their current PIN stops working.`,
    confirmText: 'Reset PIN',
    done: 'PIN reset and sent to the customer.',
  },
  'reset-password': {
    title: 'Send password reset',
    message: (n, c) => `A one-time code to reset the password will be sent to ${c.email || n}.`,
    confirmText: 'Send reset code',
    done: 'Password reset code sent.',
  },
};

export function CustomerActions({
  customer,
  onDone,
  hideView,
  label,
}: {
  customer: RetailUser;
  onDone?: () => void;
  /** Hide "View customer" when already on the customer page. */
  hideView?: boolean;
  /** When set, render a labelled button (page header) instead of the icon-only row trigger. */
  label?: string;
}) {
  const [pending, setPending] = useState<ActionKey | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, toastHolder] = message.useMessage();

  const [suspendUser] = useSuspendUserMutation();
  const [activateUser] = useActivateUserMutation();
  const [blockUser] = useBlockUserMutation();
  const [resetPin] = useResetPinMutation();
  const [resetPassword] = useResetPasswordMutation();
  const [unlockLogin] = useUnlockLoginMutation();

  const name = fullName(customer);
  const suspended = customer.status === 'Suspended';

  const run = async (key: ActionKey) => {
    if (!customer.id) return;
    const calls = {
      suspend: suspendUser,
      activate: activateUser,
      block: blockUser,
      unlock: unlockLogin,
      'reset-pin': resetPin,
      'reset-password': resetPassword,
    } as const;
    setBusy(true);
    try {
      await calls[key](customer.id).unwrap();
      toast.success(COPY[key].done);
      onDone?.();
    } catch {
      toast.error('That did not work. Please try again.');
    } finally {
      setBusy(false);
      setPending(null);
    }
  };

  const viewItems: NonNullable<MenuProps['items']> = hideView
    ? []
    : [
        {
          key: 'view',
          icon: <ExternalLink size={14} />,
          label: <Link href={`/dashboard/retail/customers/${customer.id}`}>View customer</Link>,
        },
        { type: 'divider' },
      ];

  const items: MenuProps['items'] = [
    ...viewItems,
    suspended
      ? { key: 'activate', icon: <UserCheck size={14} />, label: 'Activate account' }
      : { key: 'suspend', icon: <UserX size={14} />, label: 'Suspend account', danger: true },
    { key: 'block', icon: <Lock size={14} />, label: 'Block or unblock account', danger: true },
    {
      key: 'unlock',
      icon: <Unlock size={14} />,
      label: `Clear failed logins${customer.loginAttempts ? ` (${customer.loginAttempts})` : ''}`,
    },
    { type: 'divider' },
    { key: 'reset-pin', icon: <KeyRound size={14} />, label: 'Reset PIN' },
    { key: 'reset-password', icon: <ShieldAlert size={14} />, label: 'Send password reset' },
  ];

  const copy = pending ? COPY[pending] : null;

  // The dialog renders in a portal, but React events still bubble through the component tree.
  // Without this, clicking inside the menu or dialog would also trigger the clickable table row.
  return (
    <span className="inline-flex" onClick={(e) => e.stopPropagation()}>
      {toastHolder}
      <Dropdown
        trigger={['click']}
        menu={{
          items,
          onClick: ({ key }) => {
            if (key !== 'view') setPending(key as ActionKey);
          },
        }}
      >
        <button
          type="button"
          aria-label={`Actions for ${name}`}
          className={
            label
              ? "inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-gray-950 px-3 py-1.5 text-sm font-medium text-white hover:bg-gray-800"
              : "cursor-pointer rounded-md p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-gray-800 dark:hover:text-white"
          }
        >
          {label ? label : <MoreVertical size={16} />}
        </button>
      </Dropdown>
      <ConfirmDialog
        open={!!copy}
        title={copy ? `${copy.title}: ${name}` : ''}
        message={copy ? copy.message(name, customer) : ''}
        confirmText={copy?.confirmText ?? 'Confirm'}
        danger={copy?.danger}
        loading={busy}
        onConfirm={() => (pending ? run(pending) : undefined)}
        onCancel={() => setPending(null)}
      />
    </span>
  );
}
