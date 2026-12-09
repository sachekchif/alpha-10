/* eslint-disable @typescript-eslint/no-explicit-any -- these helpers read backend response shapes that are not typed and have changed over time; every value is checked before use. */
import type {
  StockGroup,
  StockKind,
  StockCatalogItem,
  StockImage,
} from '@/auth/services/adminApi';

/**
 * Unwraps common backend response wrappers:
 * - { data: [...] }
 * - { items: [...] }
 * - { data: { items: [...] } }
 * - direct array
 */
export function extractList<T = any>(payload: unknown): T[] {
  if (!payload) return [];
  const root: any = (payload as any)?.data !== undefined ? (payload as any).data : payload;
  if (Array.isArray(root)) return root;
  if (Array.isArray(root?.items)) return root.items;
  if (Array.isArray(root?.data)) return root.data;
  if (Array.isArray(root?.groups)) return root.groups;
  if (Array.isArray(root?.results)) return root.results;
  return [];
}

export function extractStockGroups(payload: unknown): StockGroup[] {
  const raw = extractList<any>(payload);
  return raw
    .map((g: any, idx: number): StockGroup => {
      const kindsRaw = Array.isArray(g?.kinds)
        ? g.kinds
        : Array.isArray(g?.subgroups)
        ? g.subgroups
        : [];
      const groupId = String(g?.id ?? g?.groupId ?? idx);
      const kinds: StockKind[] = kindsRaw
        .map((k: any, kIdx: number): StockKind => ({
          id: String(k?.id ?? k?.kindId ?? `${groupId}-k-${kIdx}`),
          groupId: String(k?.groupId ?? groupId),
          code: String(k?.code ?? ''),
          name: String(k?.name ?? k?.title ?? k?.code ?? ''),
          imageUrl: k?.imageUrl ?? k?.imageBase64 ?? k?.image ?? undefined,
          sortOrder: Number(k?.sortOrder ?? k?.displayOrder ?? kIdx + 1),
          isActive: k?.isActive !== undefined ? Boolean(k.isActive) : true,
        }))
        .sort((a: StockKind, b: StockKind) => a.sortOrder - b.sortOrder);

      return {
        id: groupId,
        code: String(g?.code ?? ''),
        name: String(g?.name ?? g?.title ?? g?.code ?? ''),
        sortOrder: Number(g?.sortOrder ?? g?.displayOrder ?? idx + 1),
        isActive: g?.isActive !== undefined ? Boolean(g.isActive) : true,
        kinds,
      };
    })
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export function extractStockItems(payload: unknown): StockCatalogItem[] {
  const raw = extractList<any>(payload);
  return raw
    .map((item: any, idx: number): StockCatalogItem => ({
      id: String(item?.id ?? item?.itemId ?? idx),
      kindId: String(item?.kindId ?? ''),
      stockCode: String(item?.stockCode ?? item?.code ?? ''),
      displayName: String(item?.displayName ?? item?.name ?? item?.stockCode ?? ''),
      imageUrl: item?.imageUrl ?? item?.imageBase64 ?? item?.image ?? undefined,
      sortOrder: Number(item?.sortOrder ?? item?.displayOrder ?? idx + 1),
      isActive: item?.isActive !== undefined ? Boolean(item.isActive) : true,
    }))
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

/**
 * Supports either:
 * - Array of { stockCode, imageUrl | imageBase64 | dataUri }
 * - Record/Map { [stockCode]: "data:image/..." }
 */
export function extractStockImages(payload: unknown): StockImage[] {
  if (!payload) return [];
  const root: any = (payload as any)?.data !== undefined ? (payload as any).data : payload;
  const candidate =
    root?.items !== undefined
      ? root.items
      : root?.images !== undefined
      ? root.images
      : root?.data !== undefined
      ? root.data
      : root;

  if (Array.isArray(candidate)) {
    return candidate
      .map((entry: any): StockImage | null => {
        const stockCode = String(entry?.stockCode ?? entry?.code ?? '').trim();
        const imageUrl = String(
          entry?.imageUrl ?? entry?.imageBase64 ?? entry?.dataUri ?? entry?.url ?? ''
        ).trim();
        if (!stockCode) return null;
        return { stockCode, imageUrl };
      })
      .filter((x): x is StockImage => Boolean(x))
      .sort((a, b) => a.stockCode.localeCompare(b.stockCode));
  }

  if (candidate && typeof candidate === 'object') {
    return Object.entries(candidate)
      .filter(([k, v]) => typeof k === 'string' && typeof v === 'string')
      .map(([stockCode, imageUrl]) => ({
        stockCode: stockCode.trim(),
        imageUrl: String(imageUrl).trim(),
      }))
      .sort((a, b) => a.stockCode.localeCompare(b.stockCode));
  }

  return [];
}

export interface NormalizedPermissionsMatrix {
  roles: string[];
  actions: string[];
  /** Keyed by `${role}|||${action}` */
  allowed: Record<string, boolean>;
}

export function permissionKey(role: string, action: string): string {
  return `${role}|||${action}`;
}

/**
 * Normalizes any reasonable permissions matrix shape returned by GET /api/admin/permissions:
 * 1. Flat array: [{ role, action, allowed }]
 * 2. Grouped by role: { roles: [{ role, actions/permissions: [{ action, allowed }] }] } or direct array of role objects
 * 3. Map of maps: { [role]: { [action]: boolean } }
 * 4. { roles: string[], actions: string[], items/matrix/permissions: [...] }
 */
export function extractPermissions(payload: unknown): NormalizedPermissionsMatrix {
  const rolesSet = new Set<string>();
  const actionsSet = new Set<string>();
  const allowed: Record<string, boolean> = {};

  if (!payload) {
    return { roles: [], actions: [], allowed };
  }

  const root: any = (payload as any)?.data !== undefined ? (payload as any).data : payload;

  const recordEntry = (roleRaw: unknown, actionRaw: unknown, allowedRaw: unknown) => {
    const role = String(roleRaw ?? '').trim();
    const action = String(actionRaw ?? '').trim();
    if (!role || !action) return;
    rolesSet.add(role);
    actionsSet.add(action);
    allowed[permissionKey(role, action)] = Boolean(allowedRaw);
  };

  const inspectList = (arr: any[]) => {
    for (const item of arr) {
      if (!item || typeof item !== 'object') continue;
      // Flat item: { role, action, allowed }
      if (item.role !== undefined && (item.action !== undefined || item.permission !== undefined)) {
        recordEntry(
          item.role,
          item.action ?? item.permission ?? item.code,
          item.allowed ?? item.isAllowed ?? item.enabled ?? false
        );
        continue;
      }
      // Grouped by role: { role: 'Approver', permissions: [...] }
      if (item.role !== undefined || item.roleName !== undefined) {
        const rName = item.role ?? item.roleName;
        const sub = item.permissions ?? item.actions ?? item.items;
        if (Array.isArray(sub)) {
          for (const s of sub) {
            if (typeof s === 'string') {
              recordEntry(rName, s, true);
            } else if (s && typeof s === 'object') {
              recordEntry(
                rName,
                s.action ?? s.permission ?? s.code ?? s.name,
                s.allowed ?? s.isAllowed ?? s.enabled ?? false
              );
            }
          }
        } else if (sub && typeof sub === 'object') {
          for (const [act, val] of Object.entries(sub)) {
            recordEntry(rName, act, val);
          }
        }
        continue;
      }
      // Grouped by action: { action: 'Learn.View', roles: { SuperAdmin: true, ... } }
      if (item.action !== undefined || item.actionName !== undefined) {
        const aName = item.action ?? item.actionName;
        const sub = item.roles ?? item.permissions;
        if (Array.isArray(sub)) {
          for (const r of sub) {
            if (typeof r === 'string') {
              recordEntry(r, aName, true);
            } else if (r && typeof r === 'object') {
              recordEntry(
                r.role ?? r.roleName ?? r.name,
                aName,
                r.allowed ?? r.isAllowed ?? r.enabled ?? false
              );
            }
          }
        } else if (sub && typeof sub === 'object') {
          for (const [r, val] of Object.entries(sub)) {
            recordEntry(r, aName, val);
          }
        }
      }
    }
  };

  if (Array.isArray(root)) {
    inspectList(root);
  } else if (root && typeof root === 'object') {
    if (Array.isArray(root.roles) && root.roles.every((r: any) => typeof r === 'string')) {
      root.roles.forEach((r: string) => rolesSet.add(r));
    }
    if (Array.isArray(root.actions) && root.actions.every((a: any) => typeof a === 'string')) {
      root.actions.forEach((a: string) => actionsSet.add(a));
    }

    const listCandidates = [
      root.items,
      root.permissions,
      root.matrix,
      root.data,
      root.roles,
      root.actions,
    ];
    let handledList = false;
    for (const c of listCandidates) {
      if (Array.isArray(c) && c.some((x) => x && typeof x === 'object')) {
        inspectList(c);
        handledList = true;
      }
    }

    if (!handledList) {
      const mapCandidate = root.matrix && typeof root.matrix === 'object' ? root.matrix : root;
      for (const [key, val] of Object.entries(mapCandidate)) {
        if (['statusCode', 'statusMessage', 'roles', 'actions'].includes(key)) continue;
        if (val && typeof val === 'object' && !Array.isArray(val)) {
          for (const [subKey, subVal] of Object.entries(val as Record<string, unknown>)) {
            if (typeof subVal === 'boolean') {
              recordEntry(key, subKey, subVal);
            }
          }
        }
      }
    }
  }

  // Put SuperAdmin first if present
  const roles = Array.from(rolesSet).sort((a, b) => {
    const aSuper = a.toLowerCase() === 'superadmin';
    const bSuper = b.toLowerCase() === 'superadmin';
    if (aSuper && !bSuper) return -1;
    if (!aSuper && bSuper) return 1;
    return a.localeCompare(b);
  });

  const actions = Array.from(actionsSet).sort((a, b) => a.localeCompare(b));

  return { roles, actions, allowed };
}

export interface HumanizedAction {
  raw: string;
  module: string;
  label: string;
}

const WORD_SPLIT_RE = /([a-z0-9])([A-Z])/g;

function formatWords(input: string): string {
  return input
    .replace(WORD_SPLIT_RE, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Turns technical action codes like "Learn.Create" or "support:assign_case"
 * into a human-friendly module and action label for admins.
 */
export function humanizeAction(raw: string): HumanizedAction {
  const trimmed = (raw || '').trim();
  const parts = trimmed.split(/[.:/]/).filter(Boolean);
  if (parts.length >= 2) {
    const moduleName = formatWords(parts[0]);
    const label = formatWords(parts.slice(1).join(' '));
    return { raw: trimmed, module: moduleName || 'General', label: label || trimmed };
  }
  const words = formatWords(trimmed).split(' ');
  if (words.length >= 2) {
    return {
      raw: trimmed,
      module: words[0],
      label: words.join(' '),
    };
  }
  return {
    raw: trimmed,
    module: 'General',
    label: formatWords(trimmed) || trimmed,
  };
}
