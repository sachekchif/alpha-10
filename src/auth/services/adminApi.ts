import { flattenFundDetail } from '@/lib/fundDetail';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

// ─── helpers ────────────────────────────────────────────────────────────────
const getBaseUrl = () => {
  const envUrl =
    process.env.NEXT_PUBLIC_API_URL ||
    'https://mobile-test.alpha10group.com/alphaten-admin/api';
  return envUrl.replace(/\/+$/, '');
};

// ─── shared API wrapper ──────────────────────────────────────────────────────
export interface ApiResponse<T = unknown> {
  statusCode: number;
  statusMessage: string;
  data?: T;
}

export type AdminDashboardPeriod = 'today' | 'week' | 'month' | 'custom';
export type AdminDashboardSegment = 'all' | 'retail' | 'corporate';

export interface AdminDashboardOverview {
  period: AdminDashboardPeriod;
  segment: AdminDashboardSegment;
  customers: {
    total: number;
    active: number;
    pending: number;
    suspended: number;
  };
  transactions: {
    totalCount: number;
    successfulCount: number;
    pendingCount: number;
    failedCount: number;
    totalValue: number;
  };
  cashflow: {
    inflow: number;
    outflow: number;
    net: number;
    currency: string;
  };
  previousPeriod?: {
    customerCountChangePercent?: number;
    transactionCountChangePercent?: number;
    totalValueChangePercent?: number;
  };
}

export interface AdminTransactionFlowPoint {
  timestamp: string;
  inflow: number;
  outflow: number;
}

export interface AdminTransactionFlow {
  points: AdminTransactionFlowPoint[];
  currency: string;
  totals: {
    inflow: number;
    outflow: number;
    net: number;
  };
}

export interface AdminTransaction {
  id: string;
  segment: string;
  transactionRef?: string;
  customerId?: string;
  customerName?: string;
  accountNumber?: string;
  counterparty?: string;
  type: string;
  status: string;
  amount: number;
  currency?: string;
  createdAt: string;
  failureReason?: string;
}

export interface AdminTransactionsResponse {
  items: AdminTransaction[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface AdminTransactionsFilter {
  page?: number;
  pageSize?: number;
  search?: string;
  segment?: AdminDashboardSegment;
  type?: string;
  status?: string;
  from?: string;
  to?: string;
  minAmount?: number;
  maxAmount?: number;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
}

export interface AdminBillPayment {
  id: string;
  transactionRef?: string;
  customerId?: string;
  customerName?: string;
  service?: string;
  provider?: string;
  amount: number;
  currency?: string;
  status: string;
  createdAt: string;
  failureReason?: string;
}

export interface AdminBillPaymentsFilter {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  provider?: string;
  from?: string;
  to?: string;
  minAmount?: number;
  maxAmount?: number;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
}

export interface AdminBillPaymentsResponse {
  items: AdminBillPayment[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface AdminTransactionFlowFilter {
  from: string;
  to: string;
  interval: 'hour' | 'day' | 'week' | 'month';
  segment: AdminDashboardSegment;
}

export interface AdminUploadResult {
  url?: string;
  playbackUrl?: string;
}

export type AdminUploadRequest =
  | { file: File; articleId: string; webinarId?: never }
  | { file: File; webinarId: string; articleId?: never }
  | { file: File; articleId?: never; webinarId?: never };

// ─── Admin Users ─────────────────────────────────────────────────────────────
export interface AdminUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  createdAt?: string;
  isActive?: boolean;
}

export interface AdminUsersResponse {
  users?: AdminUser[];
  items?: AdminUser[];
  data?: AdminUser[];
  totalCount?: number;
  page?: number;
  pageNumber?: number;
  pageSize?: number;
}

export interface CreateAdminRequest {
  firstName: string;
  lastName: string;
  email: string;
  role: string;
}

// ─── Audit Trail ─────────────────────────────────────────────────────────────
export interface AuditTrailEntry {
  id: string;
  module: string;
  action: string;
  referenceId?: string;
  performedById?: string;
  performedByName?: string;
  performedByEmail?: string;
  performedByRole?: string;
  previousStatus?: string | null;
  newStatus?: string | null;
  remarks?: string | null;
  description?: string;
  createdAt?: string;
  timestamp?: string;
}

export interface AuditTrailFilter {
  module?: string;
  action?: string;
  referenceId?: string;
  performedById?: string;
  pageNumber?: number;
  pageSize?: number;
}

export type AdminRole = 'SuperAdmin' | 'Approver' | 'Initiator' | 'Audit' | 'Control' | 'Operations';

// ─── Investment Education ────────────────────────────────────────────────────
export interface InvestmentEducation {
  id: string;
  code: string;
  title: string;
  heroText?: string;
  detailsText?: string;
  howItWorksText?: string;
  riskLevel?: string;
  capitalGuaranteed?: boolean;
  returnsGuaranteed?: boolean;
  withdrawalRestrictions?: boolean;
  isActive?: boolean;
  displayOrder?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateInvestmentEducationRequest {
  code: string;
  title: string;
  heroText?: string;
  detailsText?: string;
  howItWorksText?: string;
  riskLevel?: string;
  capitalGuaranteed?: boolean;
  returnsGuaranteed?: boolean;
  withdrawalRestrictions?: boolean;
  isActive?: boolean;
  displayOrder?: number;
}

// ─── Mutual Fund Contents ────────────────────────────────────────────────────
export interface MutualFundContent {
  id: string;
  fundId: string;
  displayName: string;
  shortDescription?: string;
  riskLevel?: string;
  isRecommended?: boolean;
  durationLabel?: string;
  expectedYieldLabel?: string;
  howYouEarnText?: string;
  isActive?: boolean;
  displayOrder?: number;
  createdAt?: string;
  updatedAt?: string;
  /** Returned by the single-fund endpoint. */
  allocations?: AllocationItem[];
  holdings?: HoldingItem[];
}

export interface CreateMutualFundRequest {
  fundId: string;
  displayName: string;
  shortDescription?: string;
  riskLevel?: string;
  isRecommended?: boolean;
  durationLabel?: string;
  expectedYieldLabel?: string;
  howYouEarnText?: string;
  isActive?: boolean;
  displayOrder?: number;
}

export interface AllocationItem {
  id?: string;
  assetName: string;
  minPercent: number;
  maxPercent: number;
  colorHex?: string;
  displayOrder?: number;
}

export interface HoldingItem {
  id?: string;
  holdingName: string;
  minPercent: number;
  maxPercent: number;
  displayOrder?: number;
}

// ─── Portfolio Settings ──────────────────────────────────────────────────────
export interface PortfolioCategory {
  id: string;
  code: string;
  name: string;
  isActive?: boolean;
  displayOrder?: number;
  createdAt?: string;
}

export interface CreatePortfolioCategoryRequest {
  code: string;
  name: string;
  isActive?: boolean;
  displayOrder?: number;
}

export interface PortfolioDuration {
  id: string;
  durationMonths: number;
  label: string;
  expectedReturnMinPercent?: number;
  expectedReturnMaxPercent?: number;
  badge?: string;
  earlyExitPenaltyPercent?: number;
  isActive?: boolean;
  displayOrder?: number;
  createdAt?: string;
}

export interface CreatePortfolioDurationRequest {
  durationMonths: number;
  label: string;
  expectedReturnMinPercent?: number;
  expectedReturnMaxPercent?: number;
  badge?: string;
  earlyExitPenaltyPercent?: number;
  isActive?: boolean;
  displayOrder?: number;
}

export type CashInflowProductGroup = 'mutual_funds' | 'fixed_returns' | 'bonds' | 'stocks';

export interface UpsertCashInflowGlRequest {
  productGroup: CashInflowProductGroup;
  productId: string;
  productDescription: string;
  accountId: string;
  planId: string;
  accountDescription: string;
  currency: string;
  isActive: boolean;
  allowInvestment: boolean;
}

export interface CashInflowGlMapping extends UpsertCashInflowGlRequest {
  id: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface BulkUpdateCashInflowGlsRequest {
  items: UpsertCashInflowGlRequest[];
}

export interface FundingAccountGl {
  id: string;
  code: string;
  accountId: string;
  description: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface UpsertFundingAccountGlRequest {
  code: string;
  accountId: string;
  description: string;
  isActive: boolean;
}

export interface UpdateMinimumInvestmentRequest {
  minimumInvestmentAmount: number;
}

export interface SystemDateResponse {
  systemDate: string | null;
}

export interface ApiProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
}

// ─── Learn Management: Topics ────────────────────────────────────────────────
export interface LearnTopic {
  id: string;
  code: string;
  title: string;
  description?: string;
  displayOrder?: number;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateLearnTopicRequest {
  code: string;
  title: string;
  description?: string;
  displayOrder?: number;
  isActive?: boolean;
}

// ─── Learn Management: Articles ──────────────────────────────────────────────
export interface LearnArticle {
  id: string;
  code: string;
  topicCode: string;
  title: string;
  summary: string;
  body: string;
  keyTakeaway: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  readMinutes: number;
  mediaType: 'None' | 'Image' | 'Video';
  mediaUrl?: string;
  nextArticleCode?: string;
  displayOrder?: number;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateLearnArticleRequest {
  code: string;
  topicCode: string;
  title: string;
  summary: string;
  body: string;
  keyTakeaway: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  readMinutes: number;
  mediaType: 'None' | 'Image' | 'Video';
  mediaUrl?: string;
  nextArticleCode?: string;
  displayOrder?: number;
  isActive?: boolean;
}

// ─── Learn Management: Glossary ──────────────────────────────────────────────
export interface LearnGlossaryTerm {
  id: string;
  term: string;
  definition: string;
  displayOrder?: number;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateLearnGlossaryRequest {
  term: string;
  definition: string;
  displayOrder?: number;
  isActive?: boolean;
}

// ─── Learn Management: Quiz ──────────────────────────────────────────────────
export interface QuizOption {
  label: string;
  body: string;
  isCorrect: boolean;
  displayOrder: number;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  displayOrder: number;
  options: QuizOption[];
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateQuizQuestionRequest {
  prompt: string;
  displayOrder: number;
  options: QuizOption[];
}

// ─── Learn Management: Webinars ─────────────────────────────────────────────
export interface LearnWebinar {
  id: string;
  code: string;
  title: string;
  durationMinutes: number;
  videoUrl: string;
  displayOrder?: number;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateLearnWebinarRequest {
  code: string;
  title: string;
  durationMinutes: number;
  videoUrl: string;
  displayOrder?: number;
  isActive?: boolean;
}

// ─── Support Management ──────────────────────────────────────────────────────
export interface SupportCase {
  id: string;
  userId?: string;
  caseNumber?: string;
  ticketNumber?: string;
  category?: string;
  subject: string;
  customerName?: string;
  customerEmail?: string;
  priority?: 'Low' | 'Medium' | 'High' | 'Critical';
  status?: SupportCaseStatus;
  assignedAdminUserId?: string;
  assignedTo?: string;
  categoryCode?: string;
  categoryName?: string;
  isOverdue?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type SupportCaseStatus = 'Open' | 'WaitingOnUs' | 'WaitingOnYou' | 'Resolved';

export interface SupportCaseNote {
  id: string;
  author: string;
  body: string;
  isInternal: boolean;
  createdAt: string;
}

export interface WalletTransaction {
  id: string;
  amount: number;
  type: 'Credit' | 'Debit';
  description: string;
  timestamp: string;
}

export interface SupportMessage {
  id: string;
  authorName?: string;
  authorType?: string;
  body: string;
  isInternal: boolean;
  createdAt: string;
}

export interface SupportCaseDetails extends SupportCase {
  customerId?: string;
  userId?: string;
  slaDueAt?: string;
  assignedAdminName?: string;
  messages?: SupportMessage[];
  customerWallet?: {
    accountNumber?: string;
    balance?: number;
    currency?: string;
    tier?: string;
  };
  recentTransactions?: WalletTransaction[];
  notes?: SupportCaseNote[];
}

export interface SupportCaseDetailResponse {
  case: SupportCaseDetails;
  customer?: {
    fullName?: string;
    email?: string;
    phoneNumber?: string;
    customerId?: string;
    bvnLast4?: string;
  };
  wallet?: {
    walletNumber?: string;
    balance?: number;
    currency?: string;
    tier?: string;
  };
  recentTransactions?: SupportTransaction[];
}

export interface SupportTransaction {
  id: string;
  amount: number;
  transactionType?: string;
  status?: string;
  transactionDate?: string;
}

export interface SupportCategory {
  id: string;
  code: string;
  title: string;
  description?: string;
  displayOrder?: number;
  isActive?: boolean;
  caseCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface SupportMacro {
  id?: string;
  code: string;
  title: string;
  body: string;
  setsStatusTo?: string;
}

export interface AssignSupportCaseRequest {
  adminUserId: string | null;
}

export interface AddSupportNoteRequest {
  body: string;
  isInternal: boolean;
}

export interface UpdateSupportCaseStatusRequest {
  status: SupportCaseStatus;
}

export interface UpsertSupportCategoryRequest {
  code?: string;
  title: string;
  description?: string;
  displayOrder?: number;
  isActive?: boolean;
}

// ─── Stock Catalog ───────────────────────────────────────────────────────────
// Backend naming: Group (market, e.g. NGX / US) → Kind (category, e.g. Equities) → Item (stock).
export interface StockKind {
  id: string;
  groupId: string;
  code: string;
  name: string;
  imageUrl?: string;
  sortOrder: number;
  isActive: boolean;
}

export interface StockGroup {
  id: string;
  code: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
  kinds: StockKind[];
}

export interface StockCatalogItem {
  id: string;
  kindId: string;
  stockCode: string;
  displayName: string;
  imageUrl?: string;
  sortOrder: number;
  isActive: boolean;
}

export interface StockImage {
  stockCode: string;
  imageUrl: string;
}

export interface UpsertStockGroupRequest {
  code: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
}

export interface UpsertStockKindRequest {
  groupId: string;
  code: string;
  name: string;
  imageBase64?: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface UpsertCatalogItemRequest {
  kindId: string;
  stockCode: string;
  displayName: string;
  imageBase64?: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface UpsertStockImageRequest {
  stockCode: string;
  imageBase64: string;
  mimeType?: string;
}

// ─── Roles & Permissions ─────────────────────────────────────────────────────
export interface RolePermission {
  role: string;
  action: string;
  allowed: boolean;
}

export type UpdateRolePermissionItem = RolePermission;

// ─── createApi ───────────────────────────────────────────────────────────────
export const adminApi = createApi({
  reducerPath: 'adminApi',
  baseQuery: fetchBaseQuery({
    baseUrl: getBaseUrl(),
    prepareHeaders: (headers) => {
      if (typeof window !== 'undefined') {
        const token =
          localStorage.getItem('alpha10_token') ||
          sessionStorage.getItem('alpha10_token');
        if (token) {
          headers.set('authorization', `Bearer ${token}`);
        }
      }
      return headers;
    },
  }),
  tagTypes: [
    'AdminDashboard',
    'AdminTransactions',
    'AdminBillPayments',
    'AdminUsers',
    'AdminUser',
    'AuditTrail',
    'InvestmentEducation',
    'InvestmentEducationItem',
    'MutualFundContents',
    'MutualFundContent',
    'PortfolioCategories',
    'PortfolioDurations',
    'RetailSettings',
    'LearnTopics',
    'LearnArticles',
    'LearnGlossary',
    'LearnQuiz',
    'LearnWebinars',
    'SupportCases',
    'SupportCase',
    'SupportCategories',
    'SupportMacros',
    'FundingAccountGLs',
    'MinimumInvestment',
    'StockGroups',
    'StockItems',
    'StockImages',
    'Permissions',
  ],
  endpoints: (builder) => ({
    // ── General dashboard and ledger ────────────────────────────────────────
    getAdminDashboardOverview: builder.query<
      ApiResponse<AdminDashboardOverview>,
      { period: AdminDashboardPeriod; segment: AdminDashboardSegment; from?: string; to?: string }
    >({
      query: ({ period, segment, from, to }) => {
        const params = new URLSearchParams({ period, segment });
        if (from) params.set('from', from);
        if (to) params.set('to', to);
        return `/admin/dashboard/overview?${params.toString()}`;
      },
      providesTags: ['AdminDashboard'],
    }),

    getAdminTransactionFlow: builder.query<
      ApiResponse<AdminTransactionFlow>,
      AdminTransactionFlowFilter
    >({
      query: ({ from, to, interval, segment }) => {
        const params = new URLSearchParams({ from, to, interval, segment });
        return `/admin/dashboard/transaction-flow?${params.toString()}`;
      },
      providesTags: ['AdminDashboard'],
    }),

    getAdminTransactions: builder.query<ApiResponse<AdminTransactionsResponse>, AdminTransactionsFilter>({
      query: (filter = {}) => {
        const params = new URLSearchParams();
        Object.entries(filter).forEach(([key, value]) => {
          if (value !== undefined && value !== '') params.set(key, String(value));
        });
        return `/admin/transactions?${params.toString()}`;
      },
      providesTags: ['AdminTransactions'],
    }),

    getAdminTransactionById: builder.query<ApiResponse<AdminTransaction>, string>({
      query: (id) => `/admin/transactions/${encodeURIComponent(id)}`,
      providesTags: (_result, _error, id) => [{ type: 'AdminTransactions', id }],
    }),

    getAdminBillPayments: builder.query<ApiResponse<AdminBillPaymentsResponse>, AdminBillPaymentsFilter>({
      query: (filter = {}) => {
        const params = new URLSearchParams();
        Object.entries(filter).forEach(([key, value]) => {
          if (value !== undefined && value !== '') params.set(key, String(value));
        });
        return `/admin/bill-payments?${params.toString()}`;
      },
      providesTags: ['AdminBillPayments'],
    }),

    getAdminBillPaymentById: builder.query<ApiResponse<AdminBillPayment>, string>({
      query: (id) => `/admin/bill-payments/${encodeURIComponent(id)}`,
      providesTags: (_result, _error, id) => [{ type: 'AdminBillPayments', id }],
    }),

    uploadAdminFile: builder.mutation<ApiResponse<AdminUploadResult>, AdminUploadRequest>({
      query: ({ file, articleId, webinarId }) => {
        const body = new FormData();
        body.append('file', file);
        if (articleId) body.append('articleId', articleId);
        if (webinarId) body.append('webinarId', webinarId);
        return {
          url: '/admin/uploads',
          method: 'POST',
          body,
        };
      },
      invalidatesTags: ['LearnArticles', 'LearnWebinars'],
    }),

    // ── Admin Users ──────────────────────────────────────────────────────────
    getAdminUsers: builder.query<
      ApiResponse<AdminUsersResponse>,
      { pageNumber?: number; pageSize?: number; role?: string }
    >({
      query: ({ pageNumber = 1, pageSize = 20, role } = {}) => {
        const params = new URLSearchParams({
          page: String(pageNumber),
          pageSize: String(pageSize),
        });
        if (role && role !== 'All') params.append('Role', role);
        return `/admin/users?${params.toString()}`;
      },
      providesTags: ['AdminUsers'],
    }),

    getAdminUser: builder.query<ApiResponse<AdminUser>, string>({
      query: (id) => `/admin/users/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'AdminUser', id }],
    }),

    createAdminUser: builder.mutation<ApiResponse<AdminUser>, CreateAdminRequest>({
      query: (body) => ({
        url: '/admin/users',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['AdminUsers'],
    }),

    // ── Audit Trail ──────────────────────────────────────────────────────────
    getAuditTrail: builder.query<ApiResponse<{ items?: AuditTrailEntry[]; data?: AuditTrailEntry[]; totalCount?: number }>, AuditTrailFilter>({
      query: ({ module, action, referenceId, performedById, pageNumber = 1, pageSize = 20 } = {}) => {
        const params = new URLSearchParams({
          page: String(pageNumber),
          pageSize: String(pageSize),
        });
        if (module) params.append('module', module);
        if (action) params.append('action', action);
        if (referenceId) params.append('referenceId', referenceId);
        if (performedById) params.append('performedById', performedById);
        return `/admin/audit-trail?${params.toString()}`;
      },
      providesTags: ['AuditTrail'],
    }),

    // ── Investment Education ─────────────────────────────────────────────────
    getInvestmentEducations: builder.query<ApiResponse<{ items?: InvestmentEducation[]; data?: InvestmentEducation[]; totalCount?: number } | InvestmentEducation[]>, void>({
      query: () => '/admin/investment-education',
      providesTags: ['InvestmentEducation'],
    }),

    getInvestmentEducation: builder.query<ApiResponse<InvestmentEducation>, string>({
      query: (id) => `/admin/investment-education/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'InvestmentEducationItem', id }],
    }),

    createInvestmentEducation: builder.mutation<ApiResponse<InvestmentEducation>, CreateInvestmentEducationRequest>({
      query: (body) => ({
        url: '/admin/investment-education',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['InvestmentEducation'],
    }),

    updateInvestmentEducation: builder.mutation<ApiResponse<InvestmentEducation>, { id: string; body: CreateInvestmentEducationRequest }>({
      query: ({ id, body }) => ({
        url: `/admin/investment-education/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        'InvestmentEducation',
        { type: 'InvestmentEducationItem', id },
      ],
    }),

    deleteInvestmentEducation: builder.mutation<ApiResponse<unknown>, string>({
      query: (id) => ({
        url: `/admin/investment-education/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['InvestmentEducation'],
    }),

    // ── Mutual Fund Contents ─────────────────────────────────────────────────
    getMutualFundContents: builder.query<ApiResponse<{ items?: MutualFundContent[]; data?: MutualFundContent[]; totalCount?: number } | MutualFundContent[]>, void>({
      query: () => '/admin/mutual-fund-contents',
      providesTags: ['MutualFundContents'],
    }),

    getMutualFundContent: builder.query<ApiResponse<MutualFundContent>, string>({
      query: (id) => `/admin/mutual-fund-contents/${id}`,
      transformResponse: (response: ApiResponse<unknown>) => ({
        ...response,
        data: flattenFundDetail<MutualFundContent>(response.data),
      }),
      providesTags: (_result, _error, id) => [{ type: 'MutualFundContent', id }],
    }),

    createMutualFundContent: builder.mutation<ApiResponse<MutualFundContent>, CreateMutualFundRequest>({
      query: (body) => ({
        url: '/admin/mutual-fund-contents',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['MutualFundContents'],
    }),

    updateMutualFundContent: builder.mutation<ApiResponse<MutualFundContent>, { id: string; body: CreateMutualFundRequest }>({
      query: ({ id, body }) => ({
        url: `/admin/mutual-fund-contents/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        'MutualFundContents',
        { type: 'MutualFundContent', id },
      ],
    }),

    deleteMutualFundContent: builder.mutation<ApiResponse<unknown>, string>({
      query: (id) => ({
        url: `/admin/mutual-fund-contents/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['MutualFundContents'],
    }),

    updateMutualFundAllocations: builder.mutation<ApiResponse<unknown>, { id: string; items: AllocationItem[] }>({
      query: ({ id, items }) => ({
        url: `/admin/mutual-fund-contents/${id}/allocations`,
        method: 'PUT',
        body: { items },
      }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'MutualFundContent', id }],
    }),

    updateMutualFundHoldings: builder.mutation<ApiResponse<unknown>, { id: string; items: HoldingItem[] }>({
      query: ({ id, items }) => ({
        url: `/admin/mutual-fund-contents/${id}/holdings`,
        method: 'PUT',
        body: { items },
      }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'MutualFundContent', id }],
    }),

    // Single-row allocation / holding operations
    addMutualFundAllocation: builder.mutation<ApiResponse<unknown>, { id: string; body: AllocationItem }>({
      query: ({ id, body }) => ({
        url: `/admin/mutual-fund-contents/${id}/allocations`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'MutualFundContent', id }],
    }),

    updateMutualFundAllocation: builder.mutation<
      ApiResponse<unknown>,
      { id: string; allocationId: string; body: AllocationItem }
    >({
      query: ({ id, allocationId, body }) => ({
        url: `/admin/mutual-fund-contents/${id}/allocations/${allocationId}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'MutualFundContent', id }],
    }),

    deleteMutualFundAllocation: builder.mutation<ApiResponse<unknown>, { id: string; allocationId: string }>({
      query: ({ id, allocationId }) => ({
        url: `/admin/mutual-fund-contents/${id}/allocations/${allocationId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'MutualFundContent', id }],
    }),

    addMutualFundHolding: builder.mutation<ApiResponse<unknown>, { id: string; body: HoldingItem }>({
      query: ({ id, body }) => ({
        url: `/admin/mutual-fund-contents/${id}/holdings`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'MutualFundContent', id }],
    }),

    updateMutualFundHolding: builder.mutation<
      ApiResponse<unknown>,
      { id: string; holdingId: string; body: HoldingItem }
    >({
      query: ({ id, holdingId, body }) => ({
        url: `/admin/mutual-fund-contents/${id}/holdings/${holdingId}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'MutualFundContent', id }],
    }),

    deleteMutualFundHolding: builder.mutation<ApiResponse<unknown>, { id: string; holdingId: string }>({
      query: ({ id, holdingId }) => ({
        url: `/admin/mutual-fund-contents/${id}/holdings/${holdingId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'MutualFundContent', id }],
    }),

    // ── Stock Catalog ────────────────────────────────────────────────────────
    getStockGroups: builder.query<ApiResponse<unknown>, void>({
      query: () => '/admin/stock-catalog/groups',
      providesTags: ['StockGroups'],
    }),

    createStockGroup: builder.mutation<ApiResponse<unknown>, UpsertStockGroupRequest>({
      query: (body) => ({ url: '/admin/stock-catalog/groups', method: 'POST', body }),
      invalidatesTags: ['StockGroups'],
    }),

    updateStockGroup: builder.mutation<ApiResponse<unknown>, { id: string; body: UpsertStockGroupRequest }>({
      query: ({ id, body }) => ({ url: `/admin/stock-catalog/groups/${id}`, method: 'PUT', body }),
      invalidatesTags: ['StockGroups'],
    }),

    deleteStockGroup: builder.mutation<ApiResponse<unknown>, string>({
      query: (id) => ({ url: `/admin/stock-catalog/groups/${id}`, method: 'DELETE' }),
      invalidatesTags: ['StockGroups', 'StockItems'],
    }),

    createStockKind: builder.mutation<ApiResponse<unknown>, UpsertStockKindRequest>({
      query: (body) => ({ url: '/admin/stock-catalog/kinds', method: 'POST', body }),
      invalidatesTags: ['StockGroups'],
    }),

    updateStockKind: builder.mutation<ApiResponse<unknown>, { id: string; body: UpsertStockKindRequest }>({
      query: ({ id, body }) => ({ url: `/admin/stock-catalog/kinds/${id}`, method: 'PUT', body }),
      invalidatesTags: ['StockGroups', 'StockItems'],
    }),

    deleteStockKind: builder.mutation<ApiResponse<unknown>, string>({
      query: (id) => ({ url: `/admin/stock-catalog/kinds/${id}`, method: 'DELETE' }),
      invalidatesTags: ['StockGroups', 'StockItems'],
    }),

    getStockItems: builder.query<ApiResponse<unknown>, string | void>({
      query: (kindId) =>
        kindId
          ? `/admin/stock-catalog/items?kindId=${encodeURIComponent(kindId)}`
          : '/admin/stock-catalog/items',
      providesTags: ['StockItems'],
    }),

    createStockItem: builder.mutation<ApiResponse<unknown>, UpsertCatalogItemRequest>({
      query: (body) => ({ url: '/admin/stock-catalog/items', method: 'POST', body }),
      invalidatesTags: ['StockItems', 'StockImages'],
    }),

    updateStockItem: builder.mutation<ApiResponse<unknown>, { id: string; body: UpsertCatalogItemRequest }>({
      query: ({ id, body }) => ({ url: `/admin/stock-catalog/items/${id}`, method: 'PUT', body }),
      invalidatesTags: ['StockItems', 'StockImages'],
    }),

    deleteStockItem: builder.mutation<ApiResponse<unknown>, string>({
      query: (id) => ({ url: `/admin/stock-catalog/items/${id}`, method: 'DELETE' }),
      invalidatesTags: ['StockItems'],
    }),

    getStockImages: builder.query<ApiResponse<unknown>, void>({
      query: () => '/admin/stock-catalog/images',
      providesTags: ['StockImages'],
    }),

    upsertStockImage: builder.mutation<ApiResponse<unknown>, UpsertStockImageRequest>({
      query: (body) => ({ url: '/admin/stock-catalog/images', method: 'POST', body }),
      invalidatesTags: ['StockImages', 'StockItems'],
    }),

    deleteStockImage: builder.mutation<ApiResponse<unknown>, string>({
      query: (stockCode) => ({
        url: `/admin/stock-catalog/images/${encodeURIComponent(stockCode)}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['StockImages', 'StockItems'],
    }),

    // ── Roles & Permissions ──────────────────────────────────────────────────
    getPermissions: builder.query<ApiResponse<unknown>, void>({
      query: () => '/admin/permissions',
      providesTags: ['Permissions'],
    }),

    updatePermissions: builder.mutation<ApiResponse<unknown>, UpdateRolePermissionItem[]>({
      query: (body) => ({ url: '/admin/permissions', method: 'PUT', body }),
      invalidatesTags: ['Permissions'],
    }),

    // ── Portfolio Categories ─────────────────────────────────────────────────
    getPortfolioCategories: builder.query<ApiResponse<{ items?: PortfolioCategory[]; data?: PortfolioCategory[] }>, void>({
      query: () => '/admin/portfolio-settings/categories',
      providesTags: ['PortfolioCategories'],
    }),

    createPortfolioCategory: builder.mutation<ApiResponse<PortfolioCategory>, CreatePortfolioCategoryRequest>({
      query: (body) => ({
        url: '/admin/portfolio-settings/categories',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['PortfolioCategories'],
    }),

    updatePortfolioCategory: builder.mutation<ApiResponse<PortfolioCategory>, { id: string; body: CreatePortfolioCategoryRequest }>({
      query: ({ id, body }) => ({
        url: `/admin/portfolio-settings/categories/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['PortfolioCategories'],
    }),

    deletePortfolioCategory: builder.mutation<ApiResponse<unknown>, string>({
      query: (id) => ({
        url: `/admin/portfolio-settings/categories/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['PortfolioCategories'],
    }),

    // ── Portfolio Durations ──────────────────────────────────────────────────
    getPortfolioDurations: builder.query<ApiResponse<{ items?: PortfolioDuration[]; data?: PortfolioDuration[] }>, void>({
      query: () => '/admin/portfolio-settings/durations',
      providesTags: ['PortfolioDurations'],
    }),

    createPortfolioDuration: builder.mutation<ApiResponse<PortfolioDuration>, CreatePortfolioDurationRequest>({
      query: (body) => ({
        url: '/admin/portfolio-settings/durations',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['PortfolioDurations'],
    }),

    updatePortfolioDuration: builder.mutation<ApiResponse<PortfolioDuration>, { id: string; body: CreatePortfolioDurationRequest }>({
      query: ({ id, body }) => ({
        url: `/admin/portfolio-settings/durations/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['PortfolioDurations'],
    }),

    deletePortfolioDuration: builder.mutation<ApiResponse<unknown>, string>({
      query: (id) => ({
        url: `/admin/portfolio-settings/durations/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['PortfolioDurations'],
    }),

    // ── Retail Settings (GL Mapping & CORE System Date) ─────────────────────
    getRetailGLs: builder.query<ApiResponse<CashInflowGlMapping[]>, void>({
      query: () => '/admin/settings/Fetch-GLs',
      providesTags: ['RetailSettings'],
    }),

    updateRetailGLs: builder.mutation<ApiResponse<CashInflowGlMapping[]>, BulkUpdateCashInflowGlsRequest>({
      query: (body) => ({
        url: '/admin/settings/UpdateGls',
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['RetailSettings'],
    }),

    getFundingAccountGLs: builder.query<ApiResponse<FundingAccountGl[]>, void>({
      query: () => '/admin/settings/Fetch-Funding-GLs',
      providesTags: ['FundingAccountGLs'],
    }),

    updateFundingAccountGL: builder.mutation<ApiResponse<FundingAccountGl>, UpsertFundingAccountGlRequest>({
      query: (body) => ({
        url: '/admin/settings/UpdateFundingGl',
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['FundingAccountGLs'],
    }),

    getMinimumInvestment: builder.query<ApiResponse<unknown>, void>({
      query: () => '/admin/settings/Fetch-Minimum-Investment',
      providesTags: ['MinimumInvestment'],
    }),

    updateMinimumInvestment: builder.mutation<ApiResponse<unknown>, UpdateMinimumInvestmentRequest>({
      query: (body) => ({
        url: '/admin/settings/UpdateMinimumInvestment',
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['MinimumInvestment'],
    }),

    getSystemDate: builder.query<ApiResponse<SystemDateResponse>, void>({
      query: () => '/admin/settings/Fetch-System-Date',
      providesTags: ['RetailSettings'],
    }),

    updateSystemDate: builder.mutation<ApiResponse<SystemDateResponse>, { systemDate: string }>({
      query: (body) => ({
        url: '/admin/settings/UpdateSystemDate',
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['RetailSettings'],
    }),

    // ── Learn: Topics ────────────────────────────────────────────────────────
    getLearnTopics: builder.query<ApiResponse<LearnTopic[] | { items: LearnTopic[] }>, void>({
      query: () => '/admin/learn/topics',
      providesTags: ['LearnTopics'],
    }),

    createLearnTopic: builder.mutation<ApiResponse<LearnTopic>, CreateLearnTopicRequest>({
      query: (body) => ({
        url: '/admin/learn/topics',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['LearnTopics'],
    }),

    updateLearnTopic: builder.mutation<ApiResponse<LearnTopic>, { id: string; body: CreateLearnTopicRequest }>({
      query: ({ id, body }) => ({
        url: `/admin/learn/topics/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['LearnTopics'],
    }),

    deleteLearnTopic: builder.mutation<ApiResponse<unknown>, string>({
      query: (id) => ({
        url: `/admin/learn/topics/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['LearnTopics'],
    }),

    // ── Learn: Articles ──────────────────────────────────────────────────────
    getLearnArticles: builder.query<ApiResponse<LearnArticle[] | { items: LearnArticle[] }>, void>({
      query: () => '/admin/learn/articles',
      providesTags: ['LearnArticles'],
    }),

    getLearnArticleById: builder.query<ApiResponse<LearnArticle>, string>({
      query: (id) => `/admin/learn/articles/${id}`,
      providesTags: ['LearnArticles'],
    }),

    createLearnArticle: builder.mutation<ApiResponse<LearnArticle>, CreateLearnArticleRequest>({
      query: (body) => ({
        url: '/admin/learn/articles',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['LearnArticles'],
    }),

    updateLearnArticle: builder.mutation<ApiResponse<LearnArticle>, { id: string; body: CreateLearnArticleRequest }>({
      query: ({ id, body }) => ({
        url: `/admin/learn/articles/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['LearnArticles'],
    }),

    deleteLearnArticle: builder.mutation<ApiResponse<unknown>, string>({
      query: (id) => ({
        url: `/admin/learn/articles/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['LearnArticles'],
    }),

    // ── Learn: Glossary ──────────────────────────────────────────────────────
    getLearnGlossary: builder.query<ApiResponse<LearnGlossaryTerm[] | { items: LearnGlossaryTerm[] }>, void>({
      query: () => '/admin/learn/glossary',
      providesTags: ['LearnGlossary'],
    }),

    createLearnGlossary: builder.mutation<ApiResponse<LearnGlossaryTerm>, CreateLearnGlossaryRequest>({
      query: (body) => ({
        url: '/admin/learn/glossary',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['LearnGlossary'],
    }),

    updateLearnGlossary: builder.mutation<ApiResponse<LearnGlossaryTerm>, { id: string; body: CreateLearnGlossaryRequest }>({
      query: ({ id, body }) => ({
        url: `/admin/learn/glossary/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['LearnGlossary'],
    }),

    deleteLearnGlossary: builder.mutation<ApiResponse<unknown>, string>({
      query: (id) => ({
        url: `/admin/learn/glossary/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['LearnGlossary'],
    }),

    // ── Learn: Quiz ──────────────────────────────────────────────────────────
    getLearnQuiz: builder.query<ApiResponse<QuizQuestion[] | { questions?: QuizQuestion[]; items?: QuizQuestion[] } | QuizQuestion>, void>({
      query: () => '/admin/learn/quiz',
      providesTags: ['LearnQuiz'],
    }),

    createQuizQuestion: builder.mutation<ApiResponse<QuizQuestion>, CreateQuizQuestionRequest>({
      query: (body) => ({
        url: '/admin/learn/quiz/questions',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['LearnQuiz'],
    }),

    updateQuizQuestion: builder.mutation<ApiResponse<QuizQuestion>, { id: string; body: CreateQuizQuestionRequest }>({
      query: ({ id, body }) => ({
        url: `/admin/learn/quiz/questions/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['LearnQuiz'],
    }),

    deleteQuizQuestion: builder.mutation<ApiResponse<unknown>, string>({
      query: (id) => ({
        url: `/admin/learn/quiz/questions/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['LearnQuiz'],
    }),

    // ── Learn: Webinars ──────────────────────────────────────────────────────
    getLearnWebinars: builder.query<ApiResponse<LearnWebinar[] | { items: LearnWebinar[] }>, void>({
      query: () => '/admin/learn/webinars',
      providesTags: ['LearnWebinars'],
    }),

    createLearnWebinar: builder.mutation<ApiResponse<LearnWebinar>, CreateLearnWebinarRequest>({
      query: (body) => ({
        url: '/admin/learn/webinars',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['LearnWebinars'],
    }),

    updateLearnWebinar: builder.mutation<ApiResponse<LearnWebinar>, { id: string; body: CreateLearnWebinarRequest }>({
      query: ({ id, body }) => ({
        url: `/admin/learn/webinars/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['LearnWebinars'],
    }),

    deleteLearnWebinar: builder.mutation<ApiResponse<unknown>, string>({
      query: (id) => ({
        url: `/admin/learn/webinars/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['LearnWebinars'],
    }),

    // ── Retail Settings: Update Single GL ────────────────────────────────────
    updateGl: builder.mutation<ApiResponse<unknown>, UpsertCashInflowGlRequest>({
      query: (body) => ({
        url: '/admin/settings/UpdateGl',
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['RetailSettings'],
    }),

    // ── Support Management ──────────────────────────────────────────────────
    getSupportCases: builder.query<
      ApiResponse<{ items?: SupportCase[]; data?: SupportCase[]; totalCount?: number }>,
      {
        page?: number;
        pageSize?: number;
        status?: SupportCaseStatus;
        search?: string;
        assignedAdminUserId?: string;
        overdueOnly?: boolean;
      }
    >({
      query: ({ page = 1, pageSize = 20, status, search, assignedAdminUserId, overdueOnly } = {}) => {
        const params = new URLSearchParams({
          page: String(page),
          pageSize: String(pageSize),
        });
        if (status) params.append('status', status);
        if (search) params.append('search', search);
        if (assignedAdminUserId) params.append('assignedAdminUserId', assignedAdminUserId);
        if (overdueOnly) params.append('overdueOnly', 'true');
        return `/admin/support/cases?${params.toString()}`;
      },
      providesTags: ['SupportCases'],
    }),

    getSupportCaseById: builder.query<ApiResponse<SupportCaseDetailResponse>, string>({
      query: (id) => `/admin/support/cases/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'SupportCase', id }],
    }),

    assignSupportCase: builder.mutation<ApiResponse<unknown>, { id: string; body: AssignSupportCaseRequest }>({
      query: ({ id, body }) => ({
        url: `/admin/support/cases/${id}/assign`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => ['SupportCases', { type: 'SupportCase', id }],
    }),

    sendSupportMacro: builder.mutation<ApiResponse<unknown>, { id: string; code: string }>({
      query: ({ id, code }) => ({
        url: `/admin/support/cases/${id}/macros/${code}`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, { id }) => ['SupportCases', { type: 'SupportCase', id }],
    }),

    addSupportNote: builder.mutation<ApiResponse<unknown>, { id: string; body: AddSupportNoteRequest }>({
      query: ({ id, body }) => ({
        url: `/admin/support/cases/${id}/notes`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'SupportCase', id }],
    }),

    updateSupportCaseStatus: builder.mutation<ApiResponse<unknown>, { id: string; body: UpdateSupportCaseStatusRequest }>({
      query: ({ id, body }) => ({
        url: `/admin/support/cases/${id}/status`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => ['SupportCases', { type: 'SupportCase', id }],
    }),

    getSupportCategories: builder.query<ApiResponse<SupportCategory[] | { items?: SupportCategory[]; data?: SupportCategory[] }>, void>({
      query: () => '/admin/support/categories',
      providesTags: ['SupportCategories'],
    }),

    getSupportCategoryById: builder.query<ApiResponse<SupportCategory>, string>({
      query: (id) => `/admin/support/categories/${id}`,
      providesTags: ['SupportCategories'],
    }),

    createSupportCategory: builder.mutation<ApiResponse<SupportCategory>, UpsertSupportCategoryRequest>({
      query: (body) => ({
        url: '/admin/support/categories',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['SupportCategories'],
    }),

    updateSupportCategory: builder.mutation<ApiResponse<SupportCategory>, { id: string; body: UpsertSupportCategoryRequest }>({
      query: ({ id, body }) => ({
        url: `/admin/support/categories/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['SupportCategories'],
    }),

    deleteSupportCategory: builder.mutation<ApiResponse<unknown>, string>({
      query: (id) => ({
        url: `/admin/support/categories/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['SupportCategories'],
    }),

    getSupportMacros: builder.query<ApiResponse<SupportMacro[] | { items?: SupportMacro[]; data?: SupportMacro[] }>, void>({
      query: () => '/admin/support/macros',
      providesTags: ['SupportMacros'],
    }),
  }),
});

export const {
  // General dashboard and ledger
  useGetAdminDashboardOverviewQuery,
  useGetAdminTransactionFlowQuery,
  useGetAdminTransactionsQuery,
  useGetAdminTransactionByIdQuery,
  useGetAdminBillPaymentsQuery,
  useGetAdminBillPaymentByIdQuery,
  useUploadAdminFileMutation,
  // Admin Users
  useGetAdminUsersQuery,
  useGetAdminUserQuery,
  useCreateAdminUserMutation,
  // Audit Trail
  useGetAuditTrailQuery,
  // Investment Education
  useGetInvestmentEducationsQuery,
  useGetInvestmentEducationQuery,
  useCreateInvestmentEducationMutation,
  useUpdateInvestmentEducationMutation,
  useDeleteInvestmentEducationMutation,
  // Mutual Fund Contents
  useGetMutualFundContentsQuery,
  useGetMutualFundContentQuery,
  useCreateMutualFundContentMutation,
  useUpdateMutualFundContentMutation,
  useDeleteMutualFundContentMutation,
  useUpdateMutualFundAllocationsMutation,
  useUpdateMutualFundHoldingsMutation,
  useAddMutualFundAllocationMutation,
  useUpdateMutualFundAllocationMutation,
  useDeleteMutualFundAllocationMutation,
  useAddMutualFundHoldingMutation,
  useUpdateMutualFundHoldingMutation,
  useDeleteMutualFundHoldingMutation,
  // Stock Catalog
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
  // Roles & Permissions
  useGetPermissionsQuery,
  useUpdatePermissionsMutation,
  // Portfolio Categories
  useGetPortfolioCategoriesQuery,
  useCreatePortfolioCategoryMutation,
  useUpdatePortfolioCategoryMutation,
  useDeletePortfolioCategoryMutation,
  // Portfolio Durations
  useGetPortfolioDurationsQuery,
  useCreatePortfolioDurationMutation,
  useUpdatePortfolioDurationMutation,
  useDeletePortfolioDurationMutation,
  // Retail Settings
  useGetRetailGLsQuery,
  useUpdateRetailGLsMutation,
  useGetFundingAccountGLsQuery,
  useUpdateFundingAccountGLMutation,
  useGetMinimumInvestmentQuery,
  useUpdateMinimumInvestmentMutation,
  useGetSystemDateQuery,
  useUpdateSystemDateMutation,
  useUpdateGlMutation,
  // Learn: Topics
  useGetLearnTopicsQuery,
  useCreateLearnTopicMutation,
  useUpdateLearnTopicMutation,
  useDeleteLearnTopicMutation,
  // Learn: Articles
  useGetLearnArticlesQuery,
  useGetLearnArticleByIdQuery,
  useCreateLearnArticleMutation,
  useUpdateLearnArticleMutation,
  useDeleteLearnArticleMutation,
  // Learn: Glossary
  useGetLearnGlossaryQuery,
  useCreateLearnGlossaryMutation,
  useUpdateLearnGlossaryMutation,
  useDeleteLearnGlossaryMutation,
  // Learn: Quiz
  useGetLearnQuizQuery,
  useCreateQuizQuestionMutation,
  useUpdateQuizQuestionMutation,
  useDeleteQuizQuestionMutation,
  // Learn: Webinars
  useGetLearnWebinarsQuery,
  useCreateLearnWebinarMutation,
  useUpdateLearnWebinarMutation,
  useDeleteLearnWebinarMutation,
  // Support Management
  useGetSupportCasesQuery,
  useGetSupportCaseByIdQuery,
  useAssignSupportCaseMutation,
  useSendSupportMacroMutation,
  useAddSupportNoteMutation,
  useUpdateSupportCaseStatusMutation,
  useGetSupportCategoriesQuery,
  useGetSupportCategoryByIdQuery,
  useCreateSupportCategoryMutation,
  useUpdateSupportCategoryMutation,
  useDeleteSupportCategoryMutation,
  useGetSupportMacrosQuery,
} = adminApi;
