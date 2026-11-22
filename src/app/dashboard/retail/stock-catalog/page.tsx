'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { Drawer, Modal, Select, Switch, Dropdown } from 'antd';
import {
  TrendingUp,
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  Check,
  MoreHorizontal,
  Loader2,
  AlertCircle,
  Image as ImageIcon,
  Layers,
  Globe,
  Upload,
  X,
} from 'lucide-react';
import { RoleGuard } from '@/auth/components/RoleGuard';
import {
  useGetStockGroupsQuery,
  useCreateStockGroupMutation,
  useUpdateStockGroupMutation,
  useDeleteStockGroupMutation,
  useCreateStockKindMutation,
  useUpdateStockKindMutation,
  useDeleteStockKindMutation,
  useGetStockItemsQuery,
  useCreateStockItemMutation,
  useUpdateStockItemMutation,
  useDeleteStockItemMutation,
  useGetStockImagesQuery,
  useUpsertStockImageMutation,
  useDeleteStockImageMutation,
  StockGroup,
  StockKind,
  StockCatalogItem,
  StockImage,
  UpsertStockGroupRequest,
  UpsertStockKindRequest,
  UpsertCatalogItemRequest,
} from '@/auth/services/adminApi';
import { useToast } from '@/auth/components/ToastContainer';
import {
  extractStockGroups,
  extractStockItems,
  extractStockImages,
} from '@/lib/normalize';
import { fileToDataUri, toRenderableImageSrc } from '@/lib/imageFile';

type ActiveTab = 'catalog' | 'logos';

export default function StockCatalogPage() {
  return (
    <RoleGuard allowedRoles={['SuperAdmin', 'Control']}>
      <StockCatalogContent />
    </RoleGuard>
  );
}

function StockCatalogContent() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<ActiveTab>('catalog');

  // ── Queries ─────────────────────────────────────────────────────────────────
  const groupsQuery = useGetStockGroupsQuery();
  const groups = useMemo(() => extractStockGroups(groupsQuery.data), [groupsQuery.data]);

  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [selectedKindId, setSelectedKindId] = useState<string | null>(null);

  const selectedGroup = useMemo(
    () => groups.find((g) => g.id === selectedGroupId) ?? groups[0] ?? null,
    [groups, selectedGroupId]
  );

  const kinds = useMemo(() => selectedGroup?.kinds ?? [], [selectedGroup]);

  const selectedKind = useMemo(
    () => kinds.find((k) => k.id === selectedKindId) ?? kinds[0] ?? null,
    [kinds, selectedKindId]
  );

  // Sync default selections when groups/kinds load
  useEffect(() => {
    if (selectedGroup && selectedGroup.id !== selectedGroupId) {
      setSelectedGroupId(selectedGroup.id);
    }
  }, [selectedGroup, selectedGroupId]);

  useEffect(() => {
    if (selectedKind && selectedKind.id !== selectedKindId) {
      setSelectedKindId(selectedKind.id);
    } else if (!selectedKind && selectedKindId !== null) {
      setSelectedKindId(null);
    }
  }, [selectedKind, selectedKindId]);

  const itemsQuery = useGetStockItemsQuery(selectedKind?.id, {
    skip: !selectedKind?.id,
  });
  const items = useMemo(() => extractStockItems(itemsQuery.data), [itemsQuery.data]);

  const imagesQuery = useGetStockImagesQuery();
  const stockImages = useMemo(() => extractStockImages(imagesQuery.data), [imagesQuery.data]);
  const imageByCode = useMemo(() => {
    const map: Record<string, string> = {};
    for (const img of stockImages) {
      map[img.stockCode.toUpperCase()] = img.imageUrl;
    }
    return map;
  }, [stockImages]);

  // ── Mutations ───────────────────────────────────────────────────────────────
  const [createGroup, { isLoading: isCreatingGroup }] = useCreateStockGroupMutation();
  const [updateGroup, { isLoading: isUpdatingGroup }] = useUpdateStockGroupMutation();
  const [deleteGroup, { isLoading: isDeletingGroup }] = useDeleteStockGroupMutation();

  const [createKind, { isLoading: isCreatingKind }] = useCreateStockKindMutation();
  const [updateKind, { isLoading: isUpdatingKind }] = useUpdateStockKindMutation();
  const [deleteKind, { isLoading: isDeletingKind }] = useDeleteStockKindMutation();

  const [createItem, { isLoading: isCreatingItem }] = useCreateStockItemMutation();
  const [updateItem, { isLoading: isUpdatingItem }] = useUpdateStockItemMutation();
  const [deleteItem, { isLoading: isDeletingItem }] = useDeleteStockItemMutation();

  const [upsertImage, { isLoading: isSavingImage }] = useUpsertStockImageMutation();
  const [deleteImage, { isLoading: isDeletingImage }] = useDeleteStockImageMutation();

  // ── Search & filter state ───────────────────────────────────────────────────
  const [stockSearch, setStockSearch] = useState('');
  const [logoSearch, setLogoSearch] = useState('');

  const filteredItems = useMemo(() => {
    const q = stockSearch.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.stockCode.toLowerCase().includes(q) ||
        i.displayName.toLowerCase().includes(q)
    );
  }, [items, stockSearch]);

  const filteredLogos = useMemo(() => {
    const q = logoSearch.trim().toLowerCase();
    if (!q) return stockImages;
    return stockImages.filter((img) => img.stockCode.toLowerCase().includes(q));
  }, [stockImages, logoSearch]);

  // ── Market (Group) Drawer State ─────────────────────────────────────────────
  const [groupDrawer, setGroupDrawer] = useState<{
    mode: 'create' | 'edit';
    target?: StockGroup;
  } | null>(null);
  const [groupForm, setGroupForm] = useState<UpsertStockGroupRequest>({
    code: '',
    name: '',
    sortOrder: 1,
    isActive: true,
  });
  const [groupErrors, setGroupErrors] = useState<Record<string, string>>({});
  const [deleteGroupTarget, setDeleteGroupTarget] = useState<StockGroup | null>(null);
  const [deleteGroupConfirmCode, setDeleteGroupConfirmCode] = useState('');

  const openCreateGroup = () => {
    const maxOrder = groups.reduce((max, g) => Math.max(max, g.sortOrder ?? 0), 0);
    setGroupForm({
      code: '',
      name: '',
      sortOrder: maxOrder + 1,
      isActive: true,
    });
    setGroupErrors({});
    setGroupDrawer({ mode: 'create' });
  };

  const openEditGroup = (group: StockGroup) => {
    setGroupForm({
      code: group.code,
      name: group.name,
      sortOrder: group.sortOrder ?? 1,
      isActive: group.isActive ?? true,
    });
    setGroupErrors({});
    setGroupDrawer({ mode: 'edit', target: group });
  };

  const handleSaveGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!groupForm.name.trim()) errs.name = 'Market name is required';
    if (!groupForm.code.trim()) errs.code = 'Market code is required';
    else if (!/^[A-Za-z0-9_-]+$/.test(groupForm.code.trim())) {
      errs.code = 'Use only letters, numbers, hyphens, or underscores';
    }
    setGroupErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const payload: UpsertStockGroupRequest = {
      code: groupForm.code.trim().toUpperCase(),
      name: groupForm.name.trim(),
      sortOrder: Number(groupForm.sortOrder) || 1,
      isActive: groupForm.isActive,
    };

    try {
      if (groupDrawer?.mode === 'create') {
        await createGroup(payload).unwrap();
        toast.success(`Market "${payload.name}" created.`, 'Market Created');
      } else if (groupDrawer?.mode === 'edit' && groupDrawer.target) {
        await updateGroup({ id: groupDrawer.target.id, body: payload }).unwrap();
        toast.success(`Market "${payload.name}" updated.`, 'Market Updated');
      }
      setGroupDrawer(null);
      groupsQuery.refetch();
    } catch (err: any) {
      const msg =
        err?.data?.statusMessage ||
        err?.data?.message ||
        err?.data?.title ||
        'Could not save market.';
      toast.error(msg, 'Save Failed');
    }
  };

  const handleToggleGroupActive = async (group: StockGroup) => {
    try {
      await updateGroup({
        id: group.id,
        body: {
          code: group.code,
          name: group.name,
          sortOrder: group.sortOrder,
          isActive: !group.isActive,
        },
      }).unwrap();
      toast.success(
        `Market "${group.name}" is now ${!group.isActive ? 'Active' : 'Hidden'}.`,
        'Status Updated'
      );
      groupsQuery.refetch();
    } catch {
      toast.error('Failed to update market status.', 'Update Error');
    }
  };

  const handleConfirmDeleteGroup = async () => {
    if (!deleteGroupTarget) return;
    try {
      await deleteGroup(deleteGroupTarget.id).unwrap();
      toast.success(`Market "${deleteGroupTarget.name}" deleted.`, 'Market Deleted');
      setDeleteGroupTarget(null);
      setDeleteGroupConfirmCode('');
      groupsQuery.refetch();
    } catch (err: any) {
      toast.error(
        err?.data?.statusMessage || 'Failed to delete market.',
        'Delete Failed'
      );
    }
  };

  // ── Category (Kind) Drawer State ────────────────────────────────────────────
  const [kindDrawer, setKindDrawer] = useState<{
    mode: 'create' | 'edit';
    target?: StockKind;
  } | null>(null);
  const [kindForm, setKindForm] = useState<{
    groupId: string;
    code: string;
    name: string;
    imageBase64: string | null;
    existingImageUrl?: string;
    sortOrder: number;
    isActive: boolean;
  }>({
    groupId: '',
    code: '',
    name: '',
    imageBase64: null,
    sortOrder: 1,
    isActive: true,
  });
  const [kindErrors, setKindErrors] = useState<Record<string, string>>({});
  const [deleteKindTarget, setDeleteKindTarget] = useState<StockKind | null>(null);

  const openCreateKind = () => {
    if (!selectedGroup) return;
    const maxOrder = kinds.reduce((max, k) => Math.max(max, k.sortOrder ?? 0), 0);
    setKindForm({
      groupId: selectedGroup.id,
      code: '',
      name: '',
      imageBase64: null,
      existingImageUrl: undefined,
      sortOrder: maxOrder + 1,
      isActive: true,
    });
    setKindErrors({});
    setKindDrawer({ mode: 'create' });
  };

  const openEditKind = (kind: StockKind) => {
    setKindForm({
      groupId: kind.groupId || selectedGroup?.id || '',
      code: kind.code,
      name: kind.name,
      imageBase64: null, // Only send when replacing
      existingImageUrl: kind.imageUrl,
      sortOrder: kind.sortOrder ?? 1,
      isActive: kind.isActive ?? true,
    });
    setKindErrors({});
    setKindDrawer({ mode: 'edit', target: kind });
  };

  const handleSaveKind = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!kindForm.groupId) errs.groupId = 'Please choose a market';
    if (!kindForm.name.trim()) errs.name = 'Category name is required';
    if (!kindForm.code.trim()) errs.code = 'Category code is required';
    setKindErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const payload: UpsertStockKindRequest = {
      groupId: kindForm.groupId,
      code: kindForm.code.trim().toLowerCase().replace(/\s+/g, '_'),
      name: kindForm.name.trim(),
      sortOrder: Number(kindForm.sortOrder) || 1,
      isActive: kindForm.isActive,
      ...(kindForm.imageBase64 ? { imageBase64: kindForm.imageBase64 } : {}),
    };

    try {
      if (kindDrawer?.mode === 'create') {
        await createKind(payload).unwrap();
        toast.success(`Category "${payload.name}" created.`, 'Category Created');
      } else if (kindDrawer?.mode === 'edit' && kindDrawer.target) {
        await updateKind({ id: kindDrawer.target.id, body: payload }).unwrap();
        toast.success(`Category "${payload.name}" updated.`, 'Category Updated');
      }
      setKindDrawer(null);
      groupsQuery.refetch();
    } catch (err: any) {
      toast.error(
        err?.data?.statusMessage || 'Could not save category.',
        'Save Failed'
      );
    }
  };

  const handleToggleKindActive = async (kind: StockKind) => {
    try {
      await updateKind({
        id: kind.id,
        body: {
          groupId: kind.groupId || selectedGroup?.id || '',
          code: kind.code,
          name: kind.name,
          sortOrder: kind.sortOrder,
          isActive: !kind.isActive,
        },
      }).unwrap();
      toast.success(
        `Category "${kind.name}" is now ${!kind.isActive ? 'Active' : 'Hidden'}.`,
        'Status Updated'
      );
      groupsQuery.refetch();
    } catch {
      toast.error('Failed to update category status.', 'Update Error');
    }
  };

  const handleConfirmDeleteKind = async () => {
    if (!deleteKindTarget) return;
    try {
      await deleteKind(deleteKindTarget.id).unwrap();
      toast.success(`Category "${deleteKindTarget.name}" deleted.`, 'Category Deleted');
      setDeleteKindTarget(null);
      groupsQuery.refetch();
    } catch (err: any) {
      toast.error(
        err?.data?.statusMessage || 'Failed to delete category.',
        'Delete Failed'
      );
    }
  };

  // ── Stock (Item) Drawer State ───────────────────────────────────────────────
  const [itemDrawer, setItemDrawer] = useState<{
    mode: 'create' | 'edit';
    target?: StockCatalogItem;
  } | null>(null);
  const [itemForm, setItemForm] = useState<{
    kindId: string;
    stockCode: string;
    displayName: string;
    imageBase64: string | null;
    existingImageUrl?: string;
    sortOrder: number;
    isActive: boolean;
  }>({
    kindId: '',
    stockCode: '',
    displayName: '',
    imageBase64: null,
    sortOrder: 1,
    isActive: true,
  });
  const [itemErrors, setItemErrors] = useState<Record<string, string>>({});
  const [deleteItemTarget, setDeleteItemTarget] = useState<StockCatalogItem | null>(null);

  const openCreateItem = () => {
    if (!selectedKind) return;
    const maxOrder = items.reduce((max, i) => Math.max(max, i.sortOrder ?? 0), 0);
    setItemForm({
      kindId: selectedKind.id,
      stockCode: '',
      displayName: '',
      imageBase64: null,
      existingImageUrl: undefined,
      sortOrder: maxOrder + 1,
      isActive: true,
    });
    setItemErrors({});
    setItemDrawer({ mode: 'create' });
  };

  const openEditItem = (item: StockCatalogItem) => {
    setItemForm({
      kindId: item.kindId || selectedKind?.id || '',
      stockCode: item.stockCode,
      displayName: item.displayName,
      imageBase64: null,
      existingImageUrl: item.imageUrl || imageByCode[item.stockCode.toUpperCase()],
      sortOrder: item.sortOrder ?? 1,
      isActive: item.isActive ?? true,
    });
    setItemErrors({});
    setItemDrawer({ mode: 'edit', target: item });
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!itemForm.kindId) errs.kindId = 'Please select a category';
    if (!itemForm.stockCode.trim()) errs.stockCode = 'Stock code is required';
    if (!itemForm.displayName.trim()) errs.displayName = 'Display name is required';
    setItemErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const payload: UpsertCatalogItemRequest = {
      kindId: itemForm.kindId,
      stockCode: itemForm.stockCode.trim().toUpperCase(),
      displayName: itemForm.displayName.trim(),
      sortOrder: Number(itemForm.sortOrder) || 1,
      isActive: itemForm.isActive,
      ...(itemForm.imageBase64 ? { imageBase64: itemForm.imageBase64 } : {}),
    };

    try {
      if (itemDrawer?.mode === 'create') {
        await createItem(payload).unwrap();
        toast.success(`Stock "${payload.stockCode}" added to category.`, 'Stock Added');
      } else if (itemDrawer?.mode === 'edit' && itemDrawer.target) {
        await updateItem({ id: itemDrawer.target.id, body: payload }).unwrap();
        toast.success(`Stock "${payload.stockCode}" updated.`, 'Stock Updated');
      }
      setItemDrawer(null);
      itemsQuery.refetch();
      imagesQuery.refetch();
    } catch (err: any) {
      toast.error(
        err?.data?.statusMessage || 'Could not save stock assignment.',
        'Save Failed'
      );
    }
  };

  const handleToggleItemActive = async (item: StockCatalogItem) => {
    try {
      await updateItem({
        id: item.id,
        body: {
          kindId: item.kindId || selectedKind?.id || '',
          stockCode: item.stockCode,
          displayName: item.displayName,
          sortOrder: item.sortOrder,
          isActive: !item.isActive,
        },
      }).unwrap();
      toast.success(
        `Stock "${item.stockCode}" is now ${!item.isActive ? 'Active' : 'Hidden'}.`,
        'Status Updated'
      );
      itemsQuery.refetch();
    } catch {
      toast.error('Failed to update stock status.', 'Update Error');
    }
  };

  const handleConfirmDeleteItem = async () => {
    if (!deleteItemTarget) return;
    try {
      await deleteItem(deleteItemTarget.id).unwrap();
      toast.success(
        `Removed "${deleteItemTarget.stockCode}" from this category.`,
        'Stock Removed'
      );
      setDeleteItemTarget(null);
      itemsQuery.refetch();
    } catch (err: any) {
      toast.error(
        err?.data?.statusMessage || 'Failed to remove stock.',
        'Remove Failed'
      );
    }
  };

  // ── Stock Logo Library Drawer State ─────────────────────────────────────────
  const [logoDrawer, setLogoDrawer] = useState<{
    mode: 'create' | 'replace';
    stockCode: string;
    imageBase64: string;
    mimeType: string;
  } | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [deleteLogoTarget, setDeleteLogoTarget] = useState<StockImage | null>(null);

  const openAddLogo = (prefillCode = '', existingImg = '') => {
    setLogoError(null);
    setLogoDrawer({
      mode: prefillCode ? 'replace' : 'create',
      stockCode: prefillCode,
      imageBase64: existingImg,
      mimeType: 'image/png',
    });
  };

  const handleSaveLogo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!logoDrawer) return;
    if (!logoDrawer.stockCode.trim()) {
      setLogoError('Stock code is required.');
      return;
    }
    if (!logoDrawer.imageBase64) {
      setLogoError('Please choose an image file.');
      return;
    }
    try {
      await upsertImage({
        stockCode: logoDrawer.stockCode.trim().toUpperCase(),
        imageBase64: logoDrawer.imageBase64,
        mimeType: logoDrawer.mimeType,
      }).unwrap();
      toast.success(
        `Logo saved for ${logoDrawer.stockCode.trim().toUpperCase()}.`,
        'Logo Saved'
      );
      setLogoDrawer(null);
      imagesQuery.refetch();
      itemsQuery.refetch();
    } catch (err: any) {
      toast.error(
        err?.data?.statusMessage || 'Failed to save stock logo.',
        'Save Failed'
      );
    }
  };

  const handleConfirmDeleteLogo = async () => {
    if (!deleteLogoTarget) return;
    try {
      await deleteImage(deleteLogoTarget.stockCode).unwrap();
      toast.success(
        `Logo removed for ${deleteLogoTarget.stockCode}.`,
        'Logo Deleted'
      );
      setDeleteLogoTarget(null);
      imagesQuery.refetch();
      itemsQuery.refetch();
    } catch (err: any) {
      toast.error(
        err?.data?.statusMessage || 'Failed to delete logo.',
        'Delete Failed'
      );
    }
  };

  const handleRefreshAll = () => {
    groupsQuery.refetch();
    if (selectedKind?.id) itemsQuery.refetch();
    imagesQuery.refetch();
  };

  return (
    <div className="space-y-4 pb-14 w-full font-sans">
      {/* ── Page Header ──────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-medium text-gray-900 dark:text-white leading-tight">
            Stock Catalog
          </h1>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            Organize stock markets, categories, listed tickers, and company logos shown to retail investors.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRefreshAll}
            disabled={groupsQuery.isFetching || itemsQuery.isFetching || imagesQuery.isFetching}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              size={13}
              className={
                groupsQuery.isFetching || itemsQuery.isFetching || imagesQuery.isFetching
                  ? 'animate-spin'
                  : ''
              }
            />
            <span>Refresh</span>
          </button>
          {activeTab === 'catalog' ? (
            <button
              type="button"
              onClick={openCreateGroup}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#961A1C] hover:bg-[#7a1517] rounded-md shadow-xs transition cursor-pointer"
            >
              <Plus size={14} /> Add Market
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openAddLogo()}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#961A1C] hover:bg-[#7a1517] rounded-md shadow-xs transition cursor-pointer"
            >
              <Plus size={14} /> Add / Replace Logo
            </button>
          )}
        </div>
      </div>

      {/* ── Top Tab Switcher ─────────────────────────────────────────────────── */}
      <div className="flex items-center gap-2 border-b border-gray-200 dark:border-gray-800">
        <button
          type="button"
          onClick={() => setActiveTab('catalog')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'catalog'
              ? 'border-[#961A1C] text-[#961A1C]'
              : 'border-transparent text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'
          }`}
        >
          <Layers size={14} />
          <span>Markets, Categories &amp; Stocks</span>
          <span className="ml-1 px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-[10px] font-mono text-gray-600 dark:text-gray-300">
            {groups.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('logos')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'logos'
              ? 'border-[#961A1C] text-[#961A1C]'
              : 'border-transparent text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'
          }`}
        >
          <ImageIcon size={14} />
          <span>Stock Logos Library</span>
          <span className="ml-1 px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-[10px] font-mono text-gray-600 dark:text-gray-300">
            {stockImages.length}
          </span>
        </button>
      </div>

      {activeTab === 'catalog' ? (
        /* ── 3-Column Master-Detail Catalog Layout ─────────────────────────── */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Column 1: Markets (Groups) */}
          <div className="lg:col-span-3 bg-white dark:bg-gray-900 rounded-md border border-gray-200 dark:border-gray-800 shadow-xs overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-900 flex items-center justify-between">
              <div>
                <h2 className="text-xs font-bold text-gray-800 dark:text-gray-100 uppercase tracking-wider flex items-center gap-1.5">
                  <Globe size={13} className="text-[#961A1C]" />
                  <span>1. Markets</span>
                </h2>
                <p className="text-[11px] text-gray-400">Exchanges (e.g. NGX, US)</p>
              </div>
              <button
                type="button"
                onClick={openCreateGroup}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-[#961A1C] bg-[#961A1C]/10 hover:bg-[#961A1C]/20 rounded transition cursor-pointer"
              >
                <Plus size={12} /> Add
              </button>
            </div>

            <div className="divide-y divide-gray-100 dark:divide-gray-800 max-h-[540px] overflow-y-auto">
              {groupsQuery.isFetching && groups.length === 0 ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2 text-gray-400">
                  <Loader2 size={18} className="animate-spin text-[#961A1C]" />
                  <span className="text-xs">Loading markets…</span>
                </div>
              ) : groupsQuery.isError ? (
                <div className="p-6 text-center space-y-2">
                  <AlertCircle size={18} className="mx-auto text-[#961A1C]" />
                  <p className="text-xs text-gray-600 dark:text-gray-300 font-medium">
                    Failed to load markets
                  </p>
                  <button
                    type="button"
                    onClick={() => groupsQuery.refetch()}
                    className="text-xs text-[#961A1C] underline font-semibold cursor-pointer"
                  >
                    Try again
                  </button>
                </div>
              ) : groups.length === 0 ? (
                <div className="p-6 text-center space-y-2">
                  <Globe size={24} className="mx-auto text-gray-300 dark:text-gray-600" />
                  <p className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                    No markets created
                  </p>
                  <p className="text-[11px] text-gray-400">
                    Start by adding a top-level market such as NGX or US.
                  </p>
                </div>
              ) : (
                groups.map((group) => {
                  const isSelected = selectedGroup?.id === group.id;
                  return (
                    <div
                      key={group.id}
                      onClick={() => {
                        setSelectedGroupId(group.id);
                        setSelectedKindId(group.kinds[0]?.id ?? null);
                      }}
                      className={`p-3 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-[#961A1C]/8 dark:bg-[#961A1C]/20 border-l-3 border-l-[#961A1C]'
                          : 'hover:bg-gray-50 dark:hover:bg-gray-800/50'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold text-gray-900 dark:text-white truncate">
                            {group.name}
                          </span>
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                            {group.code}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 mt-1 text-[11px] text-gray-400">
                          <span>
                            {group.kinds.length}{' '}
                            {group.kinds.length === 1 ? 'category' : 'categories'}
                          </span>
                          <span>&bull;</span>
                          <span
                            className={
                              group.isActive
                                ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                                : 'text-gray-400'
                            }
                          >
                            {group.isActive ? 'Active' : 'Hidden'}
                          </span>
                        </div>
                      </div>

                      <div onClick={(e) => e.stopPropagation()}>
                        <Dropdown
                          trigger={['click']}
                          placement="bottomRight"
                          menu={{
                            items: [
                              {
                                key: 'edit',
                                label: 'Edit Market',
                                icon: <Pencil size={13} />,
                                onClick: () => openEditGroup(group),
                              },
                              {
                                key: 'toggle',
                                label: group.isActive ? 'Hide Market' : 'Activate Market',
                                icon: <Check size={13} />,
                                onClick: () => handleToggleGroupActive(group),
                              },
                              { type: 'divider' },
                              {
                                key: 'delete',
                                label: 'Delete Market',
                                danger: true,
                                icon: <Trash2 size={13} />,
                                onClick: () => {
                                  setDeleteGroupConfirmCode('');
                                  setDeleteGroupTarget(group);
                                },
                              },
                            ],
                          }}
                        >
                          <button
                            type="button"
                            className="p-1 rounded hover:bg-gray-200/70 dark:hover:bg-gray-700 text-gray-500 cursor-pointer"
                          >
                            <MoreHorizontal size={14} />
                          </button>
                        </Dropdown>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Column 2: Categories (Kinds) */}
          <div className="lg:col-span-4 bg-white dark:bg-gray-900 rounded-md border border-gray-200 dark:border-gray-800 shadow-xs overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-900 flex items-center justify-between">
              <div>
                <h2 className="text-xs font-bold text-gray-800 dark:text-gray-100 uppercase tracking-wider flex items-center gap-1.5">
                  <Layers size={13} className="text-[#961A1C]" />
                  <span>
                    2. Categories {selectedGroup ? `in ${selectedGroup.code}` : ''}
                  </span>
                </h2>
                <p className="text-[11px] text-gray-400">
                  Subgroups (e.g. Equities, ETFs)
                </p>
              </div>
              <button
                type="button"
                onClick={openCreateKind}
                disabled={!selectedGroup}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-[#961A1C] bg-[#961A1C]/10 hover:bg-[#961A1C]/20 rounded transition cursor-pointer disabled:opacity-40"
              >
                <Plus size={12} /> Add Category
              </button>
            </div>

            <div className="p-3 space-y-2 max-h-[540px] overflow-y-auto">
              {!selectedGroup ? (
                <div className="py-12 text-center text-xs text-gray-400">
                  Select a market on the left to view or add categories.
                </div>
              ) : kinds.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <Layers size={24} className="mx-auto text-gray-300 dark:text-gray-600" />
                  <p className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                    No categories in {selectedGroup.name}
                  </p>
                  <p className="text-[11px] text-gray-400 max-w-xs mx-auto">
                    Add a category like &ldquo;Equities&rdquo; or &ldquo;Banking&rdquo; under this market.
                  </p>
                  <button
                    type="button"
                    onClick={openCreateKind}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#961A1C] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Plus size={13} /> Add First Category
                  </button>
                </div>
              ) : (
                kinds.map((kind) => {
                  const isSelected = selectedKind?.id === kind.id;
                  const imgSrc = toRenderableImageSrc(kind.imageUrl);
                  return (
                    <div
                      key={kind.id}
                      onClick={() => setSelectedKindId(kind.id)}
                      className={`p-3 rounded-md border flex items-center justify-between gap-2.5 cursor-pointer transition ${
                        isSelected
                          ? 'border-[#961A1C] bg-[#961A1C]/5 dark:bg-[#961A1C]/15'
                          : 'border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-md bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 flex items-center justify-center overflow-hidden shrink-0">
                          {imgSrc ? (
                            <img
                              src={imgSrc}
                              alt={kind.name}
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <Layers size={15} className="text-gray-400" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-gray-900 dark:text-white truncate">
                            {kind.name}
                          </div>
                          <div className="flex items-center gap-2 mt-0.5 text-[11px] text-gray-400">
                            <span className="font-mono">{kind.code}</span>
                            <span>&bull;</span>
                            <span
                              className={
                                kind.isActive
                                  ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                                  : 'text-gray-400'
                              }
                            >
                              {kind.isActive ? 'Active' : 'Hidden'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div onClick={(e) => e.stopPropagation()}>
                        <Dropdown
                          trigger={['click']}
                          placement="bottomRight"
                          menu={{
                            items: [
                              {
                                key: 'edit',
                                label: 'Edit Category',
                                icon: <Pencil size={13} />,
                                onClick: () => openEditKind(kind),
                              },
                              {
                                key: 'toggle',
                                label: kind.isActive ? 'Hide Category' : 'Activate Category',
                                icon: <Check size={13} />,
                                onClick: () => handleToggleKindActive(kind),
                              },
                              { type: 'divider' },
                              {
                                key: 'delete',
                                label: 'Delete Category',
                                danger: true,
                                icon: <Trash2 size={13} />,
                                onClick: () => setDeleteKindTarget(kind),
                              },
                            ],
                          }}
                        >
                          <button
                            type="button"
                            className="p-1 rounded hover:bg-gray-200/70 dark:hover:bg-gray-700 text-gray-500 cursor-pointer"
                          >
                            <MoreHorizontal size={14} />
                          </button>
                        </Dropdown>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Column 3: Stocks in Selected Category (Items) */}
          <div className="lg:col-span-5 bg-white dark:bg-gray-900 rounded-md border border-gray-200 dark:border-gray-800 shadow-xs overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-900 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xs font-bold text-gray-800 dark:text-gray-100 uppercase tracking-wider flex items-center gap-1.5">
                  <TrendingUp size={13} className="text-[#961A1C]" />
                  <span>
                    3. Stocks {selectedKind ? `in ${selectedKind.name}` : ''}
                  </span>
                </h2>
                <p className="text-[11px] text-gray-400">
                  Assigned stock tickers &amp; display names
                </p>
              </div>
              <button
                type="button"
                onClick={openCreateItem}
                disabled={!selectedKind}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-[#961A1C] hover:bg-[#7a1517] rounded transition cursor-pointer disabled:opacity-40"
              >
                <Plus size={13} /> Add Stock
              </button>
            </div>

            {selectedKind && (
              <div className="px-3.5 py-2 border-b border-gray-100 dark:border-gray-800">
                <div className="relative">
                  <Search
                    size={13}
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="text"
                    placeholder="Filter by ticker code or company name..."
                    value={stockSearch}
                    onChange={(e) => setStockSearch(e.target.value)}
                    className="w-full pl-8 pr-3 py-1 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded text-xs text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#961A1C]"
                  />
                </div>
              </div>
            )}

            <div className="max-h-[490px] overflow-y-auto">
              {!selectedKind ? (
                <div className="py-16 text-center text-xs text-gray-400 px-4">
                  Select a category in the middle panel to manage its listed stocks.
                </div>
              ) : itemsQuery.isFetching && items.length === 0 ? (
                <div className="py-16 flex flex-col items-center justify-center gap-2 text-gray-400">
                  <Loader2 size={18} className="animate-spin text-[#961A1C]" />
                  <span className="text-xs">Loading stocks…</span>
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="py-12 text-center space-y-2 px-4">
                  <TrendingUp size={26} className="mx-auto text-gray-300 dark:text-gray-600" />
                  <p className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                    {stockSearch ? 'No stocks match your search' : `No stocks in ${selectedKind.name}`}
                  </p>
                  {!stockSearch && (
                    <button
                      type="button"
                      onClick={openCreateItem}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#961A1C] text-white text-xs font-semibold cursor-pointer"
                    >
                      <Plus size={13} /> Assign First Stock
                    </button>
                  )}
                </div>
              ) : (
                <table className="platform-table w-full text-left text-xs border-collapse">
                  <thead className="text-[10px] font-semibold text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800/80 uppercase tracking-wider">
                    <tr>
                      <th className="px-3 py-2 border-b border-gray-200 dark:border-gray-700">
                        Stock
                      </th>
                      <th className="px-2 py-2 text-center border-b border-gray-200 dark:border-gray-700">
                        Status
                      </th>
                      <th className="px-3 py-2 text-right border-b border-gray-200 dark:border-gray-700">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {filteredItems.map((item) => {
                      const logoSrc = toRenderableImageSrc(
                        item.imageUrl || imageByCode[item.stockCode.toUpperCase()]
                      );
                      return (
                        <tr
                          key={item.id}
                          className="hover:bg-blue-50/20 dark:hover:bg-gray-800/40 transition-colors"
                        >
                          <td className="px-3 py-2.5 align-middle">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 flex items-center justify-center overflow-hidden shrink-0">
                                {logoSrc ? (
                                  <img
                                    src={logoSrc}
                                    alt={item.stockCode}
                                    className="w-full h-full object-contain"
                                  />
                                ) : (
                                  <span className="font-mono text-[10px] font-bold text-gray-500">
                                    {item.stockCode.slice(0, 3)}
                                  </span>
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="font-mono text-xs font-bold text-gray-900 dark:text-white">
                                  {item.stockCode}
                                </div>
                                <div className="text-[11px] text-gray-500 dark:text-gray-400 truncate max-w-[180px]">
                                  {item.displayName}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-2 py-2.5 text-center">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                                item.isActive
                                  ? 'text-emerald-700 bg-emerald-50 dark:bg-emerald-900/30 dark:text-emerald-400'
                                  : 'text-gray-500 bg-gray-100 dark:bg-gray-800 dark:text-gray-400'
                              }`}
                            >
                              {item.isActive ? 'Active' : 'Hidden'}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditItem(item)}
                                className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 hover:text-gray-800 dark:hover:text-white cursor-pointer"
                                title="Edit stock"
                              >
                                <Pencil size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleItemActive(item)}
                                className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 hover:text-emerald-600 cursor-pointer"
                                title={item.isActive ? 'Hide stock' : 'Activate stock'}
                              >
                                <Check size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteItemTarget(item)}
                                className="p-1 rounded hover:bg-red-50 dark:hover:bg-red-950/30 text-gray-400 hover:text-red-600 cursor-pointer"
                                title="Remove from category"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* ── Stock Logos Library Tab ───────────────────────────────────────── */
        <div className="bg-white dark:bg-gray-900 rounded-md border border-gray-200 dark:border-gray-800 shadow-xs overflow-hidden">
          <div className="px-3.5 py-2.5 border-b border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900 flex flex-wrap items-center justify-between gap-2.5">
            <div className="relative min-w-[220px] flex-1 max-w-xs">
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                placeholder="Search by stock ticker code..."
                value={logoSearch}
                onChange={(e) => setLogoSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded text-xs text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#961A1C]"
              />
            </div>
            <p className="text-[11px] text-gray-500 dark:text-gray-400">
              Logos are shared by stock code across all categories.
            </p>
          </div>

          <div className="p-4">
            {imagesQuery.isFetching && stockImages.length === 0 ? (
              <div className="py-16 flex flex-col items-center justify-center gap-2 text-gray-400">
                <Loader2 size={20} className="animate-spin text-[#961A1C]" />
                <span className="text-xs">Loading stock logos…</span>
              </div>
            ) : filteredLogos.length === 0 ? (
              <div className="py-16 text-center space-y-2">
                <ImageIcon size={32} className="mx-auto text-gray-300 dark:text-gray-600" />
                <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
                  {logoSearch ? 'No matching stock logos' : 'No stock logos uploaded yet'}
                </h4>
                <p className="text-xs text-gray-500 max-w-sm mx-auto">
                  Upload company logos by ticker symbol (e.g. DANGCEM, GTCO, AAPL) so they appear automatically across the catalog.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {filteredLogos.map((img) => {
                  const src = toRenderableImageSrc(img.imageUrl);
                  return (
                    <div
                      key={img.stockCode}
                      className="p-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/40 flex flex-col items-center text-center gap-2 group"
                    >
                      <div className="w-12 h-12 rounded-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 flex items-center justify-center overflow-hidden">
                        {src ? (
                          <img
                            src={src}
                            alt={img.stockCode}
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <ImageIcon size={18} className="text-gray-400" />
                        )}
                      </div>
                      <span className="font-mono text-xs font-bold text-gray-900 dark:text-white">
                        {img.stockCode}
                      </span>
                      <div className="flex items-center gap-1.5 mt-1">
                        <button
                          type="button"
                          onClick={() => openAddLogo(img.stockCode, img.imageUrl)}
                          className="px-2 py-0.5 text-[11px] font-medium rounded border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:border-[#961A1C] cursor-pointer"
                        >
                          Replace
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteLogoTarget(img)}
                          className="p-1 text-gray-400 hover:text-red-600 cursor-pointer"
                          title="Delete logo"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Market (Group) Create/Edit Drawer ───────────────────────────────── */}
      <Drawer
        open={Boolean(groupDrawer)}
        onClose={() => setGroupDrawer(null)}
        size={440}
        destroyOnClose
        maskClosable={false}
        title={
          <div className="flex items-center gap-2 text-gray-900 dark:text-white">
            <Globe size={17} className="text-[#961A1C]" />
            <h3 className="text-sm font-semibold">
              {groupDrawer?.mode === 'create' ? 'Add Stock Market' : 'Edit Stock Market'}
            </h3>
          </div>
        }
      >
        <form onSubmit={handleSaveGroup} className="flex flex-col h-full">
          <div className="flex-1 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Market Name *
              </label>
              <input
                type="text"
                value={groupForm.name}
                onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })}
                placeholder="e.g. Nigerian Exchange (NGX)"
                className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md text-xs text-gray-900 dark:text-white"
              />
              {groupErrors.name && (
                <p className="text-xs text-red-500 mt-1">{groupErrors.name}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Market Code *
              </label>
              <input
                type="text"
                value={groupForm.code}
                onChange={(e) =>
                  setGroupForm({ ...groupForm, code: e.target.value.toUpperCase() })
                }
                placeholder="e.g. NGX or US"
                className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md text-xs font-mono text-gray-900 dark:text-white"
              />
              {groupErrors.code && (
                <p className="text-xs text-red-500 mt-1">{groupErrors.code}</p>
              )}
              <p className="text-[10px] text-gray-400 mt-1">
                Short identifier for this exchange.
              </p>
            </div>

            <div className="p-3 rounded-md bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-800/40 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-emerald-800 dark:text-emerald-400 uppercase">
                  Active Status
                </span>
                <p className="text-[11px] text-gray-600 dark:text-gray-300 mt-0.5">
                  Show this market to retail investors
                </p>
              </div>
              <Switch
                checked={groupForm.isActive}
                onChange={(checked) => setGroupForm({ ...groupForm, isActive: checked })}
              />
            </div>
          </div>

          <div className="pt-3 border-t border-gray-100 dark:border-gray-800">
            <button
              type="submit"
              disabled={isCreatingGroup || isUpdatingGroup}
              className="w-full py-2 px-4 bg-[#961A1C] hover:bg-[#7a1517] text-white rounded-md text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isCreatingGroup || isUpdatingGroup ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Check size={14} />
              )}
              <span>
                {groupDrawer?.mode === 'create' ? 'Create Market' : 'Save Changes'}
              </span>
            </button>
          </div>
        </form>
      </Drawer>

      {/* ── Category (Kind) Create/Edit Drawer ──────────────────────────────── */}
      <Drawer
        open={Boolean(kindDrawer)}
        onClose={() => setKindDrawer(null)}
        size={460}
        destroyOnClose
        maskClosable={false}
        title={
          <div className="flex items-center gap-2 text-gray-900 dark:text-white">
            <Layers size={17} className="text-[#961A1C]" />
            <h3 className="text-sm font-semibold">
              {kindDrawer?.mode === 'create' ? 'Add Stock Category' : 'Edit Stock Category'}
            </h3>
          </div>
        }
      >
        <form onSubmit={handleSaveKind} className="flex flex-col h-full">
          <div className="flex-1 space-y-4 overflow-y-auto">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Market *
              </label>
              <Select
                value={kindForm.groupId}
                onChange={(val) => setKindForm({ ...kindForm, groupId: val })}
                className="w-full text-xs"
                options={groups.map((g) => ({
                  value: g.id,
                  label: `${g.name} (${g.code})`,
                }))}
              />
              {kindErrors.groupId && (
                <p className="text-xs text-red-500 mt-1">{kindErrors.groupId}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Category Name *
              </label>
              <input
                type="text"
                value={kindForm.name}
                onChange={(e) => setKindForm({ ...kindForm, name: e.target.value })}
                placeholder="e.g. Equities"
                className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md text-xs text-gray-900 dark:text-white"
              />
              {kindErrors.name && (
                <p className="text-xs text-red-500 mt-1">{kindErrors.name}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Category Code *
              </label>
              <input
                type="text"
                value={kindForm.code}
                onChange={(e) =>
                  setKindForm({
                    ...kindForm,
                    code: e.target.value.toLowerCase().replace(/\s+/g, '_'),
                  })
                }
                placeholder="e.g. equities"
                className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md text-xs font-mono text-gray-900 dark:text-white"
              />
              {kindErrors.code && (
                <p className="text-xs text-red-500 mt-1">{kindErrors.code}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Category Icon / Image (optional, max 1 MB)
              </label>
              <ImagePickerBox
                previewSrc={toRenderableImageSrc(
                  kindForm.imageBase64 || kindForm.existingImageUrl
                )}
                hasNewImage={Boolean(kindForm.imageBase64)}
                onSelectFile={async (file) => {
                  try {
                    const { dataUri } = await fileToDataUri(file);
                    setKindForm((prev) => ({ ...prev, imageBase64: dataUri }));
                  } catch (err: any) {
                    toast.error(err?.message || 'Invalid image file.', 'Upload Error');
                  }
                }}
                onClearNew={() =>
                  setKindForm((prev) => ({ ...prev, imageBase64: null }))
                }
              />
            </div>

            <div className="p-3 rounded-md bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-800/40 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-emerald-800 dark:text-emerald-400 uppercase">
                  Active Status
                </span>
                <p className="text-[11px] text-gray-600 dark:text-gray-300 mt-0.5">
                  Show this category under the market
                </p>
              </div>
              <Switch
                checked={kindForm.isActive}
                onChange={(checked) => setKindForm({ ...kindForm, isActive: checked })}
              />
            </div>
          </div>

          <div className="pt-3 border-t border-gray-100 dark:border-gray-800">
            <button
              type="submit"
              disabled={isCreatingKind || isUpdatingKind}
              className="w-full py-2 px-4 bg-[#961A1C] hover:bg-[#7a1517] text-white rounded-md text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isCreatingKind || isUpdatingKind ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Check size={14} />
              )}
              <span>
                {kindDrawer?.mode === 'create' ? 'Create Category' : 'Save Changes'}
              </span>
            </button>
          </div>
        </form>
      </Drawer>

      {/* ── Stock (Item) Create/Edit Drawer ─────────────────────────────────── */}
      <Drawer
        open={Boolean(itemDrawer)}
        onClose={() => setItemDrawer(null)}
        size={460}
        destroyOnClose
        maskClosable={false}
        title={
          <div className="flex items-center gap-2 text-gray-900 dark:text-white">
            <TrendingUp size={17} className="text-[#961A1C]" />
            <h3 className="text-sm font-semibold">
              {itemDrawer?.mode === 'create'
                ? 'Assign Stock to Category'
                : 'Edit Stock Assignment'}
            </h3>
          </div>
        }
      >
        <form onSubmit={handleSaveItem} className="flex flex-col h-full">
          <div className="flex-1 space-y-4 overflow-y-auto">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Category *
              </label>
              <Select
                value={itemForm.kindId}
                onChange={(val) => setItemForm({ ...itemForm, kindId: val })}
                className="w-full text-xs"
                options={kinds.map((k) => ({
                  value: k.id,
                  label: `${k.name} (${selectedGroup?.code || ''})`,
                }))}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Stock Ticker Code *
              </label>
              <input
                type="text"
                value={itemForm.stockCode}
                onChange={(e) => {
                  const code = e.target.value.toUpperCase();
                  setItemForm((prev) => ({
                    ...prev,
                    stockCode: code,
                    existingImageUrl: imageByCode[code.trim()] || prev.existingImageUrl,
                  }));
                }}
                placeholder="e.g. DANGCEM or AAPL"
                className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md text-xs font-mono text-gray-900 dark:text-white"
              />
              {itemErrors.stockCode && (
                <p className="text-xs text-red-500 mt-1">{itemErrors.stockCode}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Company / Display Name *
              </label>
              <input
                type="text"
                value={itemForm.displayName}
                onChange={(e) =>
                  setItemForm({ ...itemForm, displayName: e.target.value })
                }
                placeholder="e.g. Dangote Cement Plc"
                className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md text-xs text-gray-900 dark:text-white"
              />
              {itemErrors.displayName && (
                <p className="text-xs text-red-500 mt-1">{itemErrors.displayName}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Stock Logo (optional, max 1 MB)
              </label>
              <ImagePickerBox
                previewSrc={toRenderableImageSrc(
                  itemForm.imageBase64 ||
                    imageByCode[itemForm.stockCode.trim().toUpperCase()] ||
                    itemForm.existingImageUrl
                )}
                hasNewImage={Boolean(itemForm.imageBase64)}
                onSelectFile={async (file) => {
                  try {
                    const { dataUri } = await fileToDataUri(file);
                    setItemForm((prev) => ({ ...prev, imageBase64: dataUri }));
                  } catch (err: any) {
                    toast.error(err?.message || 'Invalid image file.', 'Upload Error');
                  }
                }}
                onClearNew={() =>
                  setItemForm((prev) => ({ ...prev, imageBase64: null }))
                }
              />
              <p className="text-[10px] text-gray-400 mt-1">
                Uploading a logo here also updates the shared Stock Logos library for this ticker code.
              </p>
            </div>

            <div className="p-3 rounded-md bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-800/40 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-emerald-800 dark:text-emerald-400 uppercase">
                  Active Status
                </span>
                <p className="text-[11px] text-gray-600 dark:text-gray-300 mt-0.5">
                  Show this stock in the category
                </p>
              </div>
              <Switch
                checked={itemForm.isActive}
                onChange={(checked) => setItemForm({ ...itemForm, isActive: checked })}
              />
            </div>
          </div>

          <div className="pt-3 border-t border-gray-100 dark:border-gray-800">
            <button
              type="submit"
              disabled={isCreatingItem || isUpdatingItem}
              className="w-full py-2 px-4 bg-[#961A1C] hover:bg-[#7a1517] text-white rounded-md text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isCreatingItem || isUpdatingItem ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Check size={14} />
              )}
              <span>
                {itemDrawer?.mode === 'create' ? 'Assign Stock' : 'Save Changes'}
              </span>
            </button>
          </div>
        </form>
      </Drawer>

      {/* ── Stock Logo Add/Replace Drawer ───────────────────────────────────── */}
      <Drawer
        open={Boolean(logoDrawer)}
        onClose={() => setLogoDrawer(null)}
        size={420}
        destroyOnClose
        maskClosable={false}
        title={
          <div className="flex items-center gap-2 text-gray-900 dark:text-white">
            <ImageIcon size={17} className="text-[#961A1C]" />
            <h3 className="text-sm font-semibold">
              {logoDrawer?.mode === 'replace' ? 'Replace Stock Logo' : 'Add Stock Logo'}
            </h3>
          </div>
        }
      >
        {logoDrawer && (
          <form onSubmit={handleSaveLogo} className="flex flex-col h-full">
            <div className="flex-1 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Stock Ticker Code *
                </label>
                <input
                  type="text"
                  disabled={logoDrawer.mode === 'replace'}
                  value={logoDrawer.stockCode}
                  onChange={(e) =>
                    setLogoDrawer({
                      ...logoDrawer,
                      stockCode: e.target.value.toUpperCase(),
                    })
                  }
                  placeholder="e.g. DANGCEM"
                  className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md text-xs font-mono text-gray-900 dark:text-white disabled:opacity-60"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Logo Image * (PNG, JPG, SVG, WebP &le; 1 MB)
                </label>
                <ImagePickerBox
                  previewSrc={toRenderableImageSrc(logoDrawer.imageBase64)}
                  hasNewImage={Boolean(logoDrawer.imageBase64)}
                  onSelectFile={async (file) => {
                    try {
                      const { dataUri, mimeType } = await fileToDataUri(file);
                      setLogoError(null);
                      setLogoDrawer((prev) =>
                        prev ? { ...prev, imageBase64: dataUri, mimeType } : prev
                      );
                    } catch (err: any) {
                      setLogoError(err?.message || 'Invalid image file.');
                    }
                  }}
                  onClearNew={() =>
                    setLogoDrawer((prev) =>
                      prev ? { ...prev, imageBase64: '' } : prev
                    )
                  }
                />
              </div>

              {logoError && (
                <p className="text-xs text-red-600 bg-red-50 dark:bg-red-950/30 p-2 rounded border border-red-200 dark:border-red-900/40">
                  {logoError}
                </p>
              )}
            </div>

            <div className="pt-3 border-t border-gray-100 dark:border-gray-800">
              <button
                type="submit"
                disabled={isSavingImage}
                className="w-full py-2 px-4 bg-[#961A1C] hover:bg-[#7a1517] text-white rounded-md text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isSavingImage ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Check size={14} />
                )}
                <span>Save Logo</span>
              </button>
            </div>
          </form>
        )}
      </Drawer>

      {/* ── Delete Market Modal (Requires typing code due to cascade) ───────── */}
      <Modal
        open={Boolean(deleteGroupTarget)}
        onCancel={() => setDeleteGroupTarget(null)}
        footer={null}
        width={420}
        centered
        destroyOnClose
      >
        {deleteGroupTarget && (
          <div className="p-3 text-center space-y-3">
            <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/40 flex items-center justify-center mx-auto">
              <Trash2 size={20} className="text-[#961A1C]" />
            </div>
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">
              Delete Market &ldquo;{deleteGroupTarget.name}&rdquo;?
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Deleting <strong>{deleteGroupTarget.code}</strong> also removes its{' '}
              <strong>
                {deleteGroupTarget.kinds.length}{' '}
                {deleteGroupTarget.kinds.length === 1 ? 'category' : 'categories'}
              </strong>{' '}
              and every stock assignment inside them. This cannot be undone.
            </p>
            <div className="text-left">
              <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-300 mb-1">
                Type <span className="font-mono font-bold">{deleteGroupTarget.code}</span> to confirm:
              </label>
              <input
                type="text"
                value={deleteGroupConfirmCode}
                onChange={(e) => setDeleteGroupConfirmCode(e.target.value)}
                placeholder={deleteGroupTarget.code}
                className="w-full px-3 py-1.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded text-xs font-mono"
              />
            </div>
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteGroupTarget(null)}
                className="px-3 py-1.5 rounded-md border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-700 dark:text-gray-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteGroup}
                disabled={
                  isDeletingGroup ||
                  deleteGroupConfirmCode.trim().toUpperCase() !==
                    deleteGroupTarget.code.toUpperCase()
                }
                className="px-3.5 py-1.5 rounded-md bg-[#961A1C] hover:bg-[#7a1517] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
              >
                {isDeletingGroup && <Loader2 size={13} className="animate-spin" />}
                <span>Delete Market</span>
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* ── Delete Category Modal ───────────────────────────────────────────── */}
      <Modal
        open={Boolean(deleteKindTarget)}
        onCancel={() => setDeleteKindTarget(null)}
        footer={null}
        width={400}
        centered
        destroyOnClose
      >
        {deleteKindTarget && (
          <div className="p-3 text-center space-y-3">
            <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/40 flex items-center justify-center mx-auto">
              <Trash2 size={20} className="text-[#961A1C]" />
            </div>
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">
              Delete Category &ldquo;{deleteKindTarget.name}&rdquo;?
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Deleting this category will also remove all stock assignments listed under it. Stock logos will remain in the Stock Logos library.
            </p>
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteKindTarget(null)}
                className="px-3 py-1.5 rounded-md border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-700 dark:text-gray-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteKind}
                disabled={isDeletingKind}
                className="px-3.5 py-1.5 rounded-md bg-[#961A1C] hover:bg-[#7a1517] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isDeletingKind && <Loader2 size={13} className="animate-spin" />}
                <span>Delete Category</span>
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* ── Delete Stock Assignment Modal ───────────────────────────────────── */}
      <Modal
        open={Boolean(deleteItemTarget)}
        onCancel={() => setDeleteItemTarget(null)}
        footer={null}
        width={400}
        centered
        destroyOnClose
      >
        {deleteItemTarget && (
          <div className="p-3 text-center space-y-3">
            <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/40 flex items-center justify-center mx-auto">
              <Trash2 size={20} className="text-[#961A1C]" />
            </div>
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">
              Remove {deleteItemTarget.stockCode}?
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              This removes <strong>{deleteItemTarget.displayName}</strong> from{' '}
              <strong>{selectedKind?.name}</strong>. Its logo stays in the Stock Logos library.
            </p>
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteItemTarget(null)}
                className="px-3 py-1.5 rounded-md border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-700 dark:text-gray-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteItem}
                disabled={isDeletingItem}
                className="px-3.5 py-1.5 rounded-md bg-[#961A1C] hover:bg-[#7a1517] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isDeletingItem && <Loader2 size={13} className="animate-spin" />}
                <span>Remove Stock</span>
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* ── Delete Stock Logo Modal ─────────────────────────────────────────── */}
      <Modal
        open={Boolean(deleteLogoTarget)}
        onCancel={() => setDeleteLogoTarget(null)}
        footer={null}
        width={400}
        centered
        destroyOnClose
      >
        {deleteLogoTarget && (
          <div className="p-3 text-center space-y-3">
            <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/40 flex items-center justify-center mx-auto">
              <Trash2 size={20} className="text-[#961A1C]" />
            </div>
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">
              Delete Logo for {deleteLogoTarget.stockCode}?
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Stocks using <strong>{deleteLogoTarget.stockCode}</strong> will fall back to the default placeholder logo.
            </p>
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteLogoTarget(null)}
                className="px-3 py-1.5 rounded-md border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-700 dark:text-gray-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteLogo}
                disabled={isDeletingImage}
                className="px-3.5 py-1.5 rounded-md bg-[#961A1C] hover:bg-[#7a1517] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isDeletingImage && <Loader2 size={13} className="animate-spin" />}
                <span>Delete Logo</span>
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function ImagePickerBox({
  previewSrc,
  hasNewImage,
  onSelectFile,
  onClearNew,
}: {
  previewSrc: string | null;
  hasNewImage: boolean;
  onSelectFile: (file: File) => void;
  onClearNew: () => void;
}) {
  return (
    <div className="p-3 rounded-md border border-dashed border-gray-300 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-800/40 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-11 h-11 rounded-md bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 flex items-center justify-center overflow-hidden shrink-0">
          {previewSrc ? (
            <img src={previewSrc} alt="Preview" className="w-full h-full object-contain" />
          ) : (
            <ImageIcon size={18} className="text-gray-400" />
          )}
        </div>
        <div className="min-w-0">
          <p className="text-xs font-medium text-gray-800 dark:text-gray-200 truncate">
            {hasNewImage
              ? 'New image ready to upload'
              : previewSrc
              ? 'Current image'
              : 'No image selected'}
          </p>
          <p className="text-[11px] text-gray-400">PNG, JPG, SVG, or WebP up to 1 MB</p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {hasNewImage && (
          <button
            type="button"
            onClick={onClearNew}
            className="p-1.5 rounded border border-gray-200 dark:border-gray-700 text-gray-500 hover:text-red-600 cursor-pointer"
            title="Clear selected image"
          >
            <X size={13} />
          </button>
        )}
        <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:border-[#961A1C] cursor-pointer">
          <Upload size={12} />
          <span>{previewSrc ? 'Change' : 'Choose'}</span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/svg+xml,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onSelectFile(file);
              e.target.value = '';
            }}
          />
        </label>
      </div>
    </div>
  );
}
