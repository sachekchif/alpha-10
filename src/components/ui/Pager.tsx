'use client';

import React from 'react';
import { Pagination } from 'antd';

export function Pager({
  page,
  pageSize,
  total,
  onChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  onChange: (page: number) => void;
}) {
  const from = (page - 1) * pageSize + 1;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-1 py-4">
      <span className="text-[13px] text-gray-500">
        {from}–{Math.min(page * pageSize, total)} of {total.toLocaleString()}
      </span>
      <Pagination current={page} pageSize={pageSize} total={total} onChange={onChange} showSizeChanger={false} />
    </div>
  );
}
