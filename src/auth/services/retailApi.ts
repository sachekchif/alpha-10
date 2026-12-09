import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

// ─── Base URL helper ────────────────────────────────────────────────────────
const getBaseUrl = () => {
  const envUrl =
    process.env.NEXT_PUBLIC_API_URL ||
    'https://mobile-test.alpha10group.com/alphaten-admin/api';
  return envUrl.replace(/\/+$/, '');
};

// ─── Generic Response Wrapper ─────────────────────────────────────────────
export interface ApiResponse<T = unknown> {
  statusCode?: number;
  statusMessage?: string;
  data?: T;
  totalCount?: number;
  page?: number;
  pageSize?: number;
}

export interface ProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  additionalProp1?: string;
  additionalProp2?: string;
  additionalProp3?: string;
}

// ─── Enums & Enums Strings ─────────────────────────────────────────────────
export type UserStatus = 'Active' | 'Pending' | 'Suspended' | 'Deleted' | 'Dormant';
export type KycStatus = 'Pending' | 'Approved' | 'Rejected';

export type TransactionCategory =
  | 'CashDeposit'
  | 'CashTransfer'
  | 'CashWithdrawal'
  | 'Wallet'
  | 'MutualFund'
  | 'FixedDeposit';

export type TransactionType =
  | 'CashInflow'
  | 'CashOutflow'
  | 'CashTransfer'
  | 'WalletFunding'
  | 'WalletDebit'
  | 'WalletCredit'
  | 'WalletTransfer'
  | 'MutualFundAccountCreation'
  | 'MutualFundAccountCreationWithSubscription'
  | 'MutualFundSubscription'
  | 'MutualFundTopUpSubscription'
  | 'MutualFundRedemption'
  | 'MutualFundRedemptionAllInterest'
  | 'MutualFundRedemptionWithInterest'
  | 'FixedDepositPlacement'
  | 'FixedDepositTopUp'
  | 'FixedDepositLiquidation'
  | 'FixedDepositWithdrawal';

export type TransactionStatus = 'Pending' | 'Successful' | 'Failed' | 'Reversed';
export type VaTransactionStatus = 'Pending' | 'Successful' | 'Failed';

// ─── Retail User Models ─────────────────────────────────────────────────────
export interface RetailUser {
  id?: string;
  firstName?: string;
  lastName?: string;
  middleName?: string;
  email?: string;
  phoneNumber?: string;
  photoUrl?: string;
  username?: string;
  referralCode?: string;
  bvn?: string;
  status?: UserStatus;
  kycStatus?: KycStatus;
  dateOfBirth?: string;
  gender?: string;
  addressStreet?: string;
  addressCity?: string;
  addressState?: string;
  addressCountry?: string;
  createdAt?: string;
  updatedAt?: string;
  biometricLoginEnabled?: boolean;
  biometricForTransactionsEnabled?: boolean;
  hasSecurityQuestionsConfigured?: boolean;
  loginAttempts?: number;
  balance?: string | number;
  cashAccountNo?: string;
  customerId?: string;
  vnuban?: string;
}

export interface PaginatedRetailUsersResponse {
  items?: RetailUser[];
  users?: RetailUser[];
  data?: RetailUser[];
  totalCount?: number;
  page?: number;
  pageSize?: number;
}

export interface UpdateRetailProfileRequest {
  firstName?: string;
  lastName?: string;
  middleName?: string;
  dateOfBirth?: string;
  gender?: string;
  phoneNumber?: string;
  photoUrl?: string;
  addressStreet?: string;
  addressCity?: string;
  addressState?: string;
  addressCountry?: string;
}

/**
 * What GET /retail/users/{id} really returns: a nested summary, not a flat user.
 * See docs/superpowers/specs/2026-12-09-retail-api-fields.md
 */
export interface RetailUserSummary {
  profile?: RetailUser;
  kycStatus?: KycStatus | null;
  customerId?: string;
  notificationPreferences?: Record<string, unknown>;
  wallet?: Wallet;
  customerAccount?: {
    id?: string;
    customerId?: string;
    primaryEmail?: string;
    phoneNumber?: string;
    accountOfficerName?: string;
    accountOfficerId?: string;
  };
  virtualAccount?: { id?: string; vNuban?: string; accountName?: string; status?: string };
}

export interface RetailUserFullRecord extends RetailUser {
  profile?: RetailUser;
  kyc?: KycProfile;
  nextOfKin?: NextOfKin[];
  documents?: KycDocument[];
  cashAccounts?: CashAccount[];
  wallet?: Wallet;
  virtualAccount?: VirtualAccount;
  riskProfile?: RiskProfile;
  identityValidation?: IdentityValidation;
}

// ─── KYC Models ────────────────────────────────────────────────────────────
export interface KycProfile {
  id?: string;
  userId?: string;
  customerId?: string;
  kycLevel?: number;
  title?: string;
  otherNames?: string;
  maritalStatus?: string;
  motherMaidenName?: string;
  weddingAnniversaryDate?: string;
  nationality?: string;
  alternatePhoneNumber?: string;
  alternateEmailAddress?: string;
  addressStreet?: string;
  addressCity?: string;
  addressState?: string;
  addressCountry?: string;
  addressZipCode?: string;
  occupation?: string;
  employerName?: string;
  employmentJobTitle?: string;
  employerAddressStreet?: string;
  employerAddressCity?: string;
  employerAddressCountry?: string;
  estimatedAnnualIncome?: string;
  bankName?: string;
  bankAccountName?: string;
  bankAccountNumber?: string;
  bankBranchName?: string;
  bankAddressDetails?: string;
  identityDocType?: string;
  identityDocName?: string;
  identityDocNumber?: string;
  identityDocIssueDate?: string;
  identityDocExpiryDate?: string;
  identityDocIssueAuthority?: string;
  nationalId?: string;
  remarks?: string;
  status?: KycStatus;
  dateCreated?: string;
  dateUpdated?: string;
  updatedAt?: string;
}

export interface LedgerSummary {
  totals: { kind: string; status: string; currency: string; count: number; total: number }[];
  needsReviewCount: number;
}

export interface AwaitingApprovalItem {
  id: string;
  reference?: string;
  category?: string;
  transactionType?: string;
  amount: number;
  currency: string;
  description?: string;
  transactionDate: string;
  pendingForHours?: number;
  needsReview?: boolean;
  autoSettles?: boolean;
  customer?: { id?: string; name?: string } | null;
}

export interface AwaitingApprovalPage {
  page: number;
  pageSize: number;
  totalCount: number;
  totals: { currency: string; count: number; total: number }[];
  items: AwaitingApprovalItem[];
}

export interface LedgerTransactionRecord {
  id: string;
  customerId?: string;
  userId?: string;
  category?: string;
  transactionType?: string;
  status?: string;
  debitAccount?: string | null;
  debitAccountName?: string | null;
  creditAccount?: string | null;
  creditAccountName?: string | null;
  amount: number;
  currency?: string | null;
  fundAccountId?: string | null;
  description?: string | null;
  reference?: string;
  externalReference?: string | null;
  transactionDate: string;
}

export interface LedgerTransactionDetail {
  transaction: LedgerTransactionRecord;
  customer?: { id?: string; name?: string; email?: string; phoneNumber?: string } | null;
  kind?: string;
  needsReview?: boolean;
  relatedTransactions?: LedgerTransactionRecord[];
}

export interface PendingKycItem {
  profile?: RetailUser;
  kyc?: KycProfile;
}

export type UpdateRetailKycRequest = Partial<KycProfile>;

export interface KycDocument {
  id?: string;
  documentId?: string;
  userId?: string;
  documentType?: string;
  documentName?: string;
  documentNumber?: string;
  issueDate?: string;
  expiryDate?: string;
  issueAuthority?: string;
  status?: KycStatus;
  remarks?: string;
  contentBase64?: string;
  fileBase64?: string;
  createdAt?: string;
}

export interface NextOfKin {
  id?: string;
  userId?: string;
  fullName?: string;
  relationship?: string;
  phoneNumber?: string;
  emailAddress?: string;
  address?: string;
}

export interface RejectKycRequest {
  remarks: string;
}

export interface RejectDocumentRequest {
  remarks: string;
}

export interface IdentityValidation {
  id?: string;
  userId?: string;
  bvnVerified?: boolean;
  ninVerified?: boolean;
  bvnData?: Record<string, unknown>;
  ninData?: Record<string, unknown>;
  verifiedAt?: string;
}

export interface RiskProfile {
  id?: string;
  userId?: string;
  /** Politically exposed person. */
  isPep?: boolean;
  /** Enhanced due diligence. Note the API returns these two in snake_case. */
  edd_required?: boolean;
  edd_remarks?: string | null;
  risk_appetite?: string;
  investment_horizon?: string;
  version?: number;
  createdAt?: string;
  updatedAt?: string;
  /** Older shape, kept so existing screens still compile. */
  riskScore?: number;
  riskCategory?: string;
  assessmentDate?: string;
}

// ─── Cash Accounts ──────────────────────────────────────────────────────────
export interface CashAccount {
  id?: string;
  userId?: string;
  customerId?: string;
  customerSourceReference?: string;
  accountNumber?: string;
  accountType?: string;
  fundAccountNo?: string;
  fundAccountId?: string;
  externalReference?: string;
  subscriptionReference?: string;
  accountName?: string;
  gender?: string;
  phoneNumber?: string;
  primaryEmail?: string;
  accountOfficerName?: string;
  accountOfficerId?: string;
  planId?: string;
  balance?: number;
  currency?: string;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateRetailCashAccountRequest {
  planId: string;
}

// ─── Mutual Funds ───────────────────────────────────────────────────────────
export interface MutualFundHolding {
  id?: string;
  fundAccountId?: string;
  fundId?: string;
  fundName?: string;
  units?: number;
  currentValue?: number;
  accruedInterest?: number;
  purchaseValue?: number;
  yieldPercent?: number;
}

export interface MutualFundTransaction {
  id?: string;
  fundAccountId?: string;
  transactionType?: string;
  amount?: number;
  units?: number;
  status?: string;
  transactionDate?: string;
}

// ─── Wallet & Ledger Transactions ───────────────────────────────────────────
export interface Wallet {
  id?: string;
  userId?: string;
  customerId?: string;
  customerName?: string;
  email?: string;
  phone?: string;
  accountNumber?: string;
  walletNumber?: string;
  balance?: number;
  ledgerBalance?: number;
  currency?: string;
  status?: string;
  isSuspended?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface RetailWalletsFilter {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  minBalance?: number;
  maxBalance?: number;
  from?: string;
  to?: string;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
}

export interface RetailWalletsResponse {
  items?: Wallet[];
  data?: Wallet[];
  totalCount?: number;
  page?: number;
  pageSize?: number;
}

export interface RetailVirtualAccountsFilter {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  customerId?: string;
  from?: string;
  to?: string;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
}

export interface RetailVirtualAccountsResponse {
  items?: VirtualAccount[];
  data?: VirtualAccount[];
  totalCount?: number;
  page?: number;
  pageSize?: number;
}

export interface SymplusHolding {
  account_description?: string;
  fund_account_id?: string;
  account_opened_date?: string;
  balance_date?: string;
  balance_quantity?: number;
  cash_account_description?: string;
  cash_account_id?: string;
  cost_price?: number;
  cost_value?: number;
  current_bid_price?: number;
  current_value?: number;
  customer_id?: string;
  customer_name?: string;
  external_reference?: string;
  fund_currency?: string;
  fund_description?: string;
  fund_id?: string;
  gain_loss_amount?: number;
  total_accrued_interest?: number;
  total_purchase_amount?: number;
}

export interface MutualFundHoldingsResponse {
  localAccounts?: CashAccount[];
  symplusHoldings?: SymplusHolding[];
}

export interface LedgerTransaction {
  id?: string;
  userId?: string;
  customerId?: string;
  transactionId?: string;
  category?: string;
  type?: string;
  transactionType?: string;
  status?: string;
  amount?: number;
  fee?: number;
  currency?: string;
  debitAccount?: string;
  debitAccountName?: string;
  creditAccount?: string;
  creditAccountName?: string;
  description?: string;
  narrative?: string;
  reference?: string;
  externalReference?: string;
  fundAccountId?: string;
  fundId?: string;
  quantity?: number | null;
  interest?: number | null;
  sessionId?: string | null;
  transactionDate?: string;
  createdDate?: string;
  timestamp?: string;
}

// ─── Virtual Account ────────────────────────────────────────────────────────
export interface VirtualAccount {
  id?: string;
  userId?: string;
  customerId?: string;
  accountNumber?: string;
  accountName?: string;
  bankName?: string;
  status?: string;
  vNuban?: string;
  productType?: string;
  merchantCode?: string;
  customerReference?: string;
  type?: string;
  singleDepositLimit?: number;
  bvn?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserDevice {
  id?: string;
  userId?: string;
  deviceName?: string;
  deviceId?: string;
  platform?: string;
  osVersion?: string;
  manufacturer?: string;
  model?: string;
  ipAddress?: string;
  userAgent?: string;
  status?: string;
  lastActiveAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface VirtualAccountInflow {
  id?: string;
  accountNumber?: string;
  amount?: number;
  senderName?: string;
  senderBank?: string;
  narration?: string;
  timestamp?: string;
}

export interface VirtualAccountTransfer {
  id?: string;
  reference?: string;
  amount?: number;
  beneficiaryAccount?: string;
  beneficiaryBank?: string;
  status?: VaTransactionStatus;
  timestamp?: string;
}

// ─── Transfers & Transfer Banks ─────────────────────────────────────────────
export interface Transfer {
  id?: string;
  userId?: string;
  customer?: {
    id?: string;
    firstName?: string;
    lastName?: string;
    email?: string;
    username?: string;
  } | null;
  transactionRef?: string | null;
  ubaReference?: string | null;
  sourceAccount?: string | null;
  destinationAccount?: string | null;
  destinationAccountName?: string | null;
  destinationBankCode?: string | null;
  transferAmount?: number | null;
  amount?: number | null;
  narration?: string | null;
  senderName?: string | null;
  beneficiaryAccountName?: string | null;
  beneficiaryAccountNumber?: string | null;
  beneficiaryBankCode?: string | null;
  beneficiaryBankName?: string | null;
  status?: string | null;
  sessionId?: string | null;
  responseCode?: string | null;
  referenceNumber?: string | null;
  paymentReference?: string | null;
  responseMessage?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface TransferListData {
  transfers?: Transfer[];
  items?: Transfer[];
  data?: Transfer[];
  totalCount?: number;
  page?: number;
  pageSize?: number;
  status?: string | null;
}

export interface TransferBeneficiary {
  id?: string;
  accountNumber?: string;
  accountName?: string;
  bankName?: string;
  bankCode?: string;
  createdAt?: string;
  [key: string]: unknown;
}

export interface TransferBank {
  id: string;
  bankName: string;
  bankCode: string;
  cbnCode: string;
  createdAt?: string;
}

export interface CreateTransferBankRequest {
  bankName: string;
  bankCode: string;
  cbnCode: string;
}

export interface UpdateTransferBankRequest {
  bankName?: string;
  bankCode?: string;
  cbnCode?: string;
}

// ─── Referrals, Devices, Logs, Portfolios, Security ──────────────────────────
export interface ReferralRecord {
  id?: string;
  userId?: string;
  referredUserId?: string;
  referredName?: string;
  referredEmail?: string;
  dateReferred?: string;
  rewardStatus?: string;
}

export interface DeviceRecord {
  id: string;
  userId?: string;
  deviceName?: string;
  deviceModel?: string;
  osVersion?: string;
  ipAddress?: string;
  lastLogin?: string;
  isRevoked?: boolean;
}

export interface LoginLog {
  id?: string;
  userId?: string;
  ipAddress?: string;
  location?: string;
  device?: string;
  status?: string;
  loginTime?: string;
}

export interface PortfolioRecord {
  id: string;
  userId?: string;
  name?: string;
  totalValue?: number;
  holdingsCount?: number;
  createdAt?: string;
}

export interface SecurityQuestion {
  id?: string;
  questionText?: string;
  isConfigured?: boolean;
}

// ─── Symplus ────────────────────────────────────────────────────────────────
export interface SymplusCustomer {
  customerId?: string;
  email?: string;
  alternateEmail?: string;
  phoneNumber?: string;
  alternatePhoneNumber?: string;
  bvn?: string;
  addressStreet?: string;
  addressCity?: string;
  addressState?: string;
  addressCountry?: string;
  addressZip?: string;
  postalAddress?: string;
  employerName?: string;
  jobTitle?: string;
  employerAddressStreet?: string;
  employerAddressCity?: string;
  employerAddressState?: string;
  employerAddressCountry?: string;
  identityDocType?: string;
  identityDocName?: string;
  identityDocNumber?: string;
  identityDocIssueDate?: string;
  identityDocExpiryDate?: string;
  identityDocIssueAuthority?: string;
  remarks?: string;
}

export type UpdateSymplusRetailCustomerRequest = Partial<SymplusCustomer>;

/** GET /retail/users/{id}/networth: observed shape, snake_case rows come straight from Symplus. */
export interface SymplusNetworth {
  customerId?: string;
  netWorthAmount?: number;
  positions?: Array<{
    module_name?: string;
    customer_id?: string;
    currency_id?: string;
    currency_name?: string;
    net_worth_amount?: number;
    session_id?: string;
  }>;
  /** Older guesses, kept so existing screens still compile. They are not returned by the API. */
  cashBalance?: number;
  investmentsBalance?: number;
  totalNetworth?: number;
  currency?: string;
}

/** GET /retail/users/{id}/position: observed shape. */
export interface SymplusPosition {
  customerId?: string;
  positions?: Array<{
    customer_id?: string;
    customer_name?: string;
    product_id?: string;
    product_name?: string;
    account_id?: string;
    currency_id?: string;
    currency_name?: string;
    current_balance?: number;
    current_value?: number;
    session_id?: string;
  }>;
  /** Older guess, not returned by the API. */
  assets?: Array<{ assetType?: string; marketValue?: number; costBasis?: number }>;
}

/** GET /retail/users/{id}/portfolio/groups: observed shape (the API returns an object, not an array). */
export interface PortfolioGroupsPayload {
  currency?: string;
  total?: number;
  groups?: Array<{ code?: string; title?: string; currentValue?: number; investmentCount?: number }>;
}

// ─── Fixed Returns ──────────────────────────────────────────────────────────
export interface FixedReturnItem {
  placementId?: string;
  productId?: string;
  productDescription?: string;
  fundDescription?: string;
  customerId?: string;
  currencyId?: string;
  investmentAmount?: number;
  currentBalanceAmount?: number;
  accruedInterestAmount?: number;
  tenorDays?: number;
  maturityDate?: string;
  isClosedYesNo?: string;
}

// ─── Stocks ─────────────────────────────────────────────────────────────────
export interface StockAccount {
  id?: string;
  custAid?: string;
  infoWareId?: string;
  cscsNumber?: string;
  chnNumber?: string;
  brokerCode?: string;
  agreementAccepted?: boolean;
  agreementMessageId?: string;
  agreementAcceptedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface StocksResponse {
  stockAccount?: StockAccount;
}

// ─── Bonds ──────────────────────────────────────────────────────────────────
export interface BondHolding {
  orderNumber?: string;
  id?: string;
  bondName?: string;
  bondCode?: string;
  faceValue?: number;
  purchasePrice?: number;
  couponRate?: number;
  maturityDate?: string;
  yieldToMaturity?: number;
  accruedInterest?: number;
  status?: string;
  [key: string]: unknown;
}

// ─── Portfolio Groups ───────────────────────────────────────────────────────
export interface PortfolioGroup {
  code: string;
  name?: string;
  totalAmount?: number;
  currency?: string;
  count?: number;
  holdings?: unknown[];
  performance?: unknown;
  [key: string]: unknown;
}

// ─── PEP Reviews ────────────────────────────────────────────────────────────
export interface PepReview {
  id: string;
  userId?: string;
  customerId?: string;
  customerName?: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  riskLevel?: string;
  profile?: RetailUser;
  kyc?: KycProfile;
  nextOfKin?: NextOfKin[];
  riskAnswers?: unknown;
  remarks?: string;
  createdAt?: string;
  updatedAt?: string;
}

// ─── RTK Query API Slice ────────────────────────────────────────────────────
export const retailApi = createApi({
  reducerPath: 'retailApi',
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
      headers.set('Content-Type', 'application/json');
      return headers;
    },
  }),
  tagTypes: [
    'RetailLedger',
    'RetailUsers',
    'RetailUser',
    'RetailUserFull',
    'PendingKyc',
    'UserKyc',
    'KycDocuments',
    'KycDocument',
    'NextOfKin',
    'IdentityValidation',
    'RiskProfile',
    'CashAccounts',
    'MutualFunds',
    'MutualFundAccount',
    'MutualFundTransactions',
    'MutualFundInterest',
    'Wallet',
    'Wallets',
    'LedgerTransactions',
    'VirtualAccount',
    'VirtualAccounts',
    'VaInflows',
    'VaTransfers',
    'Transfers',
    'PendingTransfers',
    'TransferBanks',
    'Referrals',
    'Devices',
    'LoginLogs',
    'Portfolios',
    'SecurityQuestions',
    'SymplusUser',
    'SymplusNetworth',
    'SymplusPosition',
    'FixedReturns',
    'Stocks',
    'Bonds',
    'PortfolioGroups',
    'PepReviews',
  ],
  endpoints: (builder) => ({
    // ── Customers ────────────────────────────────────────────────────────────
    getRetailUsers: builder.query<
      ApiResponse<PaginatedRetailUsersResponse>,
      { page?: number; pageSize?: number; status?: string; kycStatus?: string; search?: string }
    >({
      query: ({ page = 1, pageSize = 10, status, kycStatus, search } = {}) => {
        const params = new URLSearchParams({
          page: String(page),
          pageSize: String(pageSize),
        });
        if (status && status !== 'All') params.append('status', status);
        if (kycStatus && kycStatus !== 'All') params.append('kycStatus', kycStatus);
        if (search) params.append('search', search);
        return `/retail/users?${params.toString()}`;
      },
      providesTags: ['RetailUsers'],
    }),

    getRetailUserById: builder.query<ApiResponse<RetailUserSummary>, string>({
      query: (id) => `/retail/users/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'RetailUser', id }],
    }),

    getRetailUserFull: builder.query<ApiResponse<RetailUserFullRecord>, string>({
      query: (id) => `/retail/users/${id}/full`,
      providesTags: (_result, _error, id) => [{ type: 'RetailUserFull', id }],
    }),

    // Lookups
    getRetailUserByEmail: builder.query<ApiResponse<RetailUser>, string>({
      query: (email) => `/retail/users/email/${encodeURIComponent(email)}`,
    }),
    getRetailUserByPhone: builder.query<ApiResponse<RetailUser>, string>({
      query: (phoneNumber) => `/retail/users/phone/${encodeURIComponent(phoneNumber)}`,
    }),
    getRetailUserByBvn: builder.query<ApiResponse<RetailUser>, string>({
      query: (bvn) => `/retail/users/bvn/${encodeURIComponent(bvn)}`,
    }),
    getRetailUserByUsername: builder.query<ApiResponse<RetailUser>, string>({
      query: (username) => `/retail/users/username/${encodeURIComponent(username)}`,
    }),
    getRetailUserByReferralCode: builder.query<ApiResponse<RetailUser>, string>({
      query: (code) => `/retail/users/referral-code/${encodeURIComponent(code)}`,
    }),
    getRetailUserByCashAccount: builder.query<ApiResponse<RetailUser>, string>({
      query: (accountNumber) => `/retail/users/cash-account/${encodeURIComponent(accountNumber)}`,
    }),
    getRetailUserByCustomerId: builder.query<ApiResponse<RetailUser>, string>({
      query: (customerId) => `/retail/users/customer-id/${encodeURIComponent(customerId)}`,
    }),
    getRetailUserByVnuban: builder.query<ApiResponse<RetailUser>, string>({
      query: (vnuban) => `/retail/users/vnuban/${encodeURIComponent(vnuban)}`,
    }),

    // Actions
    updateRetailProfile: builder.mutation<ApiResponse<RetailUser>, { id: string; body: UpdateRetailProfileRequest }>({
      query: ({ id, body }) => ({
        url: `/retail/users/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        'RetailUsers',
        { type: 'RetailUser', id },
        { type: 'RetailUserFull', id },
      ],
    }),

    blockUser: builder.mutation<ApiResponse<unknown>, string>({
      query: (id) => ({
        url: `/retail/users/${id}/block`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, id) => [
        'RetailUsers',
        { type: 'RetailUser', id },
      ],
    }),

    suspendUser: builder.mutation<ApiResponse<unknown>, string>({
      query: (id) => ({
        url: `/retail/users/${id}/suspend`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, id) => [
        'RetailUsers',
        { type: 'RetailUser', id },
      ],
    }),

    activateUser: builder.mutation<ApiResponse<unknown>, string>({
      query: (id) => ({
        url: `/retail/users/${id}/activate`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, id) => [
        'RetailUsers',
        { type: 'RetailUser', id },
      ],
    }),

    deleteUser: builder.mutation<ApiResponse<unknown>, string>({
      query: (id) => ({
        url: `/retail/users/${id}/delete`,
        method: 'POST',
      }),
      invalidatesTags: ['RetailUsers'],
    }),

    resetPassword: builder.mutation<ApiResponse<unknown>, string>({
      query: (id) => ({
        url: `/retail/users/${id}/reset-password`,
        method: 'POST',
      }),
    }),

    resetPin: builder.mutation<ApiResponse<unknown>, string>({
      query: (id) => ({
        url: `/retail/users/${id}/reset-pin`,
        method: 'POST',
      }),
    }),

    unlockLogin: builder.mutation<ApiResponse<unknown>, string>({
      query: (id) => ({
        url: `/retail/users/${id}/unlock-login`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, id) => [{ type: 'RetailUser', id }],
    }),

    disableBiometrics: builder.mutation<ApiResponse<unknown>, string>({
      query: (id) => ({
        url: `/retail/users/${id}/disable-biometrics`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, id) => [{ type: 'RetailUser', id }],
    }),

    resetSecurityQuestions: builder.mutation<ApiResponse<unknown>, string>({
      query: (id) => ({
        url: `/retail/users/${id}/reset-security-questions`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, id) => [{ type: 'SecurityQuestions', id }],
    }),

    getTransferBeneficiaries: builder.query<ApiResponse<TransferBeneficiary[]>, string>({
      query: (id) => `/retail/users/${id}/transfer-beneficiaries`,
      providesTags: (_result, _error, id) => [{ type: 'RetailUser', id }],
    }),

    // ── KYC Endpoints ────────────────────────────────────────────────────────
    getLedgerSummary: builder.query<ApiResponse<LedgerSummary>, void>({
      query: () => '/retail/transactions/summary',
      providesTags: ['RetailLedger'],
    }),
    getAwaitingApproval: builder.query<ApiResponse<AwaitingApprovalPage>, string | void>({
      query: (qs) => `/retail/transactions/awaiting-approval?${qs || 'Page=1&PageSize=5'}`,
      providesTags: ['RetailLedger'],
    }),
    getLedgerTransaction: builder.query<ApiResponse<LedgerTransactionDetail>, string>({
      query: (id) => `/retail/transactions/${id}`,
      providesTags: ['RetailLedger'],
    }),
    approveLedgerTransaction: builder.mutation<ApiResponse<unknown>, { id: string; remarks?: string }>({
      query: ({ id, remarks }) => ({ url: `/retail/transactions/${id}/approve`, method: 'POST', body: { remarks: remarks || null } }),
      invalidatesTags: ['RetailLedger'],
    }),
    rejectLedgerTransaction: builder.mutation<ApiResponse<unknown>, { id: string; remarks?: string }>({
      query: ({ id, remarks }) => ({ url: `/retail/transactions/${id}/reject`, method: 'POST', body: { remarks: remarks || null } }),
      invalidatesTags: ['RetailLedger', 'CashAccounts'],
    }),
    getPendingKyc: builder.query<ApiResponse<PendingKycItem[] | KycProfile[] | { items?: KycProfile[]; data?: KycProfile[] }>, void>({
      query: () => '/retail/users/kyc/pending',
      providesTags: ['PendingKyc'],
    }),

    getRetailUserKyc: builder.query<ApiResponse<KycProfile>, string>({
      query: (id) => `/retail/users/${id}/kyc`,
      providesTags: (_result, _error, id) => [{ type: 'UserKyc', id }],
    }),

    updateRetailKyc: builder.mutation<ApiResponse<KycProfile>, { id: string; body: UpdateRetailKycRequest }>({
      query: ({ id, body }) => ({
        url: `/retail/users/${id}/kyc`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'UserKyc', id }, 'PendingKyc'],
    }),

    getKycDocuments: builder.query<ApiResponse<KycDocument[]>, string>({
      query: (id) => `/retail/users/${id}/kyc/documents`,
      providesTags: (_result, _error, id) => [{ type: 'KycDocuments', id }],
    }),

    getKycDocumentById: builder.query<ApiResponse<KycDocument>, { id: string; documentId: string }>({
      query: ({ id, documentId }) => `/retail/users/${id}/kyc/documents/${documentId}`,
      providesTags: (_result, _error, { documentId }) => [{ type: 'KycDocument', id: documentId }],
    }),

    getNextOfKin: builder.query<ApiResponse<NextOfKin[]>, string>({
      query: (id) => `/retail/users/${id}/kyc/next-of-kin`,
      providesTags: (_result, _error, id) => [{ type: 'NextOfKin', id }],
    }),

    approveKyc: builder.mutation<ApiResponse<unknown>, string>({
      query: (id) => ({
        url: `/retail/users/${id}/kyc/approve`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, id) => [
        'PendingKyc',
        'RetailUsers',
        { type: 'UserKyc', id },
        { type: 'RetailUser', id },
      ],
    }),

    rejectKyc: builder.mutation<ApiResponse<unknown>, { id: string; body: RejectKycRequest }>({
      query: ({ id, body }) => ({
        url: `/retail/users/${id}/kyc/reject`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        'PendingKyc',
        'RetailUsers',
        { type: 'UserKyc', id },
        { type: 'RetailUser', id },
      ],
    }),

    approveKycDocument: builder.mutation<ApiResponse<unknown>, { id: string; documentId: string }>({
      query: ({ id, documentId }) => ({
        url: `/retail/users/${id}/kyc/documents/${documentId}/approve`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, { id, documentId }) => [
        { type: 'KycDocuments', id },
        { type: 'KycDocument', id: documentId },
      ],
    }),

    rejectKycDocument: builder.mutation<ApiResponse<unknown>, { id: string; documentId: string; body: RejectDocumentRequest }>({
      query: ({ id, documentId, body }) => ({
        url: `/retail/users/${id}/kyc/documents/${documentId}/reject`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { id, documentId }) => [
        { type: 'KycDocuments', id },
        { type: 'KycDocument', id: documentId },
      ],
    }),

    getIdentityValidation: builder.query<ApiResponse<IdentityValidation>, string>({
      query: (id) => `/retail/users/${id}/identity-validation`,
      providesTags: (_result, _error, id) => [{ type: 'IdentityValidation', id }],
    }),

    getRiskProfile: builder.query<ApiResponse<RiskProfile>, string>({
      query: (id) => `/retail/users/${id}/risk-profile`,
      providesTags: (_result, _error, id) => [{ type: 'RiskProfile', id }],
    }),

    // ── Cash Accounts ────────────────────────────────────────────────────────
    getCashAccounts: builder.query<ApiResponse<CashAccount[]>, string>({
      query: (id) => `/retail/users/${id}/cash-accounts`,
      providesTags: (_result, _error, id) => [{ type: 'CashAccounts', id }],
    }),

    createCashAccount: builder.mutation<ApiResponse<CashAccount>, { id: string; body: CreateRetailCashAccountRequest }>({
      query: ({ id, body }) => ({
        url: `/retail/users/${id}/cash-accounts`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'CashAccounts', id }],
    }),

    // ── Mutual Funds ─────────────────────────────────────────────────────────
    getMutualFundHoldings: builder.query<ApiResponse<MutualFundHolding[]>, string>({
      query: (id) => `/retail/users/${id}/mutual-funds`,
      providesTags: (_result, _error, id) => [{ type: 'MutualFunds', id }],
    }),

    getMutualFundAccount: builder.query<ApiResponse<MutualFundHolding>, { id: string; fundAccountId: string }>({
      query: ({ id, fundAccountId }) => `/retail/users/${id}/mutual-funds/${fundAccountId}`,
      providesTags: (_result, _error, { fundAccountId }) => [{ type: 'MutualFundAccount', id: fundAccountId }],
    }),

    getMutualFundTransactions: builder.query<ApiResponse<MutualFundTransaction[]>, { id: string; fundAccountId: string; startDate?: string; endDate?: string }>({
      query: ({ id, fundAccountId, startDate, endDate }) => {
        const params = new URLSearchParams();
        if (startDate) params.append('startDate', startDate);
        if (endDate) params.append('endDate', endDate);
        return `/retail/users/${id}/mutual-funds/${fundAccountId}/transactions?${params.toString()}`;
      },
      providesTags: (_result, _error, { fundAccountId }) => [{ type: 'MutualFundTransactions', id: fundAccountId }],
    }),

    getMutualFundStatement: builder.query<ApiResponse<{ statementBase64?: string }>, { id: string; fundAccountId: string; startDate?: string; endDate?: string }>({
      query: ({ id, fundAccountId, startDate, endDate }) => {
        const params = new URLSearchParams();
        if (startDate) params.append('startDate', startDate);
        if (endDate) params.append('endDate', endDate);
        return `/retail/users/${id}/mutual-funds/${fundAccountId}/statement?${params.toString()}`;
      },
    }),

    getMutualFundPenalty: builder.query<ApiResponse<{ penaltyAmount?: number }>, { id: string; fundAccountId: string; amount?: number }>({
      query: ({ id, fundAccountId, amount }) => {
        const params = new URLSearchParams();
        if (amount) params.append('amount', String(amount));
        return `/retail/users/${id}/mutual-funds/${fundAccountId}/penalty?${params.toString()}`;
      },
    }),

    getMutualFundAccruedInterest: builder.query<ApiResponse<{ accruedInterest?: number }>, { id: string; fundAccountId: string }>({
      query: ({ id, fundAccountId }) => `/retail/users/${id}/mutual-funds/${fundAccountId}/accrued-interest`,
      providesTags: (_result, _error, { fundAccountId }) => [{ type: 'MutualFundInterest', id: fundAccountId }],
    }),

    // ── Wallet & Transactions ────────────────────────────────────────────────
    getWallet: builder.query<ApiResponse<Wallet>, string>({
      query: (id) => `/retail/users/${id}/wallet`,
      providesTags: (_result, _error, id) => [{ type: 'Wallet', id }],
    }),

    getRetailWallets: builder.query<ApiResponse<RetailWalletsResponse | Wallet[]>, RetailWalletsFilter>({
      query: (filter = {}) => {
        const params = new URLSearchParams();
        Object.entries(filter).forEach(([key, value]) => {
          if (value !== undefined && value !== '') params.set(key, String(value));
        });
        return `/retail/wallets?${params.toString()}`;
      },
      providesTags: ['Wallets'],
    }),

    suspendWallet: builder.mutation<ApiResponse<unknown>, string>({
      query: (id) => ({
        url: `/retail/users/${id}/wallet/suspend`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, id) => [{ type: 'Wallet', id }],
    }),

    activateWallet: builder.mutation<ApiResponse<unknown>, string>({
      query: (id) => ({
        url: `/retail/users/${id}/wallet/activate`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, id) => [{ type: 'Wallet', id }],
    }),

    getLedgerTransactions: builder.query<
      ApiResponse<{
        transactions?: LedgerTransaction[];
        items?: LedgerTransaction[];
        data?: LedgerTransaction[];
        totalCount?: number;
        page?: number;
        pageSize?: number;
      }>,
      { id: string; category?: string; type?: string; status?: string; from?: string; to?: string; page?: number; pageSize?: number }
    >({
      query: ({ id, category, type, status, from, to, page = 1, pageSize = 10 }) => {
        const params = new URLSearchParams({
          page: String(page),
          pageSize: String(pageSize),
        });
        if (category && category !== 'All') params.append('category', category);
        if (type && type !== 'All') params.append('type', type);
        if (status && status !== 'All') params.append('status', status);
        if (from) params.append('from', from);
        if (to) params.append('to', to);
        return `/retail/users/${id}/transactions?${params.toString()}`;
      },
      providesTags: (_result, _error, { id }) => [{ type: 'LedgerTransactions', id }],
    }),

    getLedgerTransactionById: builder.query<ApiResponse<LedgerTransaction>, { id: string; transactionId: string }>({
      query: ({ id, transactionId }) => `/retail/users/${id}/transactions/${transactionId}`,
    }),

    // ── Virtual Accounts ────────────────────────────────────────────────────
    getVirtualAccount: builder.query<ApiResponse<VirtualAccount>, string>({
      query: (id) => `/retail/users/${id}/virtual-account`,
      providesTags: (_result, _error, id) => [{ type: 'VirtualAccount', id }],
    }),

    getRetailVirtualAccounts: builder.query<ApiResponse<RetailVirtualAccountsResponse | VirtualAccount[]>, RetailVirtualAccountsFilter>({
      query: (filter = {}) => {
        const params = new URLSearchParams();
        Object.entries(filter).forEach(([key, value]) => {
          if (value !== undefined && value !== '') params.set(key, String(value));
        });
        return `/retail/virtual-accounts?${params.toString()}`;
      },
      providesTags: ['VirtualAccounts'],
    }),

    getVaInflows: builder.query<ApiResponse<VirtualAccountInflow[]>, string>({
      query: (id) => `/retail/users/${id}/virtual-account/inflows`,
      providesTags: (_result, _error, id) => [{ type: 'VaInflows', id }],
    }),

    getVaTransfers: builder.query<ApiResponse<{ items?: VirtualAccountTransfer[]; totalCount?: number }>, { id: string; page?: number; pageSize?: number; status?: string }>({
      query: ({ id, page = 1, pageSize = 10, status }) => {
        const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
        if (status && status !== 'All') params.append('status', status);
        return `/retail/users/${id}/virtual-account/transfers?${params.toString()}`;
      },
      providesTags: (_result, _error, { id }) => [{ type: 'VaTransfers', id }],
    }),

    // ── Transfers & Transfer Banks ──────────────────────────────────────────
    getTransfers: builder.query<
      ApiResponse<TransferListData>,
      { page?: number; pageSize?: number; status?: string; search?: string; from?: string; to?: string }
    >({
      query: ({ page = 1, pageSize = 10, status, search, from, to } = {}) => {
        const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
        if (status && status !== 'All') params.append('status', status);
        if (search) params.append('search', search);
        if (from) params.append('from', from);
        if (to) params.append('to', to);
        return `/retail/transfers?${params.toString()}`;
      },
      providesTags: ['Transfers'],
    }),

    getPendingTransfers: builder.query<ApiResponse<TransferListData>, { page?: number; pageSize?: number }>({
      query: ({ page = 1, pageSize = 10 } = {}) => `/retail/transfers/pending?page=${page}&pageSize=${pageSize}`,
      providesTags: ['PendingTransfers'],
    }),

    getTransferBanks: builder.query<ApiResponse<{ items?: TransferBank[]; data?: TransferBank[] }>, { search?: string } | void>({
      query: (params) => {
        if (params?.search) {
          return `/retail/transfers/banks?search=${encodeURIComponent(params.search)}`;
        }
        return '/retail/transfers/banks';
      },
      providesTags: ['TransferBanks'],
    }),

    createTransferBank: builder.mutation<ApiResponse<TransferBank>, CreateTransferBankRequest>({
      query: (body) => ({
        url: '/retail/transfers/banks',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['TransferBanks'],
    }),

    updateTransferBank: builder.mutation<ApiResponse<TransferBank>, { id: string; body: UpdateTransferBankRequest }>({
      query: ({ id, body }) => ({
        url: `/retail/transfers/banks/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['TransferBanks'],
    }),

    deleteTransferBank: builder.mutation<ApiResponse<unknown>, string>({
      query: (id) => ({
        url: `/retail/transfers/banks/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['TransferBanks'],
    }),

    getTransferByRef: builder.query<ApiResponse<Transfer>, string>({
      query: (transactionRef) => `/retail/transfers/ref/${encodeURIComponent(transactionRef)}`,
    }),

    getTransfersByUserId: builder.query<ApiResponse<TransferListData>, { userId: string; page?: number; pageSize?: number; status?: string }>({
      query: ({ userId, page = 1, pageSize = 10, status }) => {
        const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
        if (status && status !== 'All') params.append('status', status);
        return `/retail/transfers/user/${userId}?${params.toString()}`;
      },
    }),

    getTransferById: builder.query<ApiResponse<Transfer>, string>({
      query: (id) => `/retail/transfers/${id}`,
    }),

    queryTransferStatus: builder.mutation<ApiResponse<Transfer>, string>({
      query: (id) => ({
        url: `/retail/transfers/${id}/query`,
        method: 'POST',
      }),
      invalidatesTags: ['Transfers', 'PendingTransfers'],
    }),

    // ── Referrals, Devices, Logs, Portfolios, Security ────────────────────────
    getReferrals: builder.query<ApiResponse<ReferralRecord[]>, string>({
      query: (id) => `/retail/users/${id}/referrals`,
      providesTags: (_result, _error, id) => [{ type: 'Referrals', id }],
    }),

    getReferredBy: builder.query<ApiResponse<ReferralRecord>, string>({
      query: (id) => `/retail/users/${id}/referred-by`,
    }),

    getDevices: builder.query<ApiResponse<DeviceRecord[]>, string>({
      query: (id) => `/retail/users/${id}/devices`,
      providesTags: (_result, _error, id) => [{ type: 'Devices', id }],
    }),

    revokeDevice: builder.mutation<ApiResponse<unknown>, { id: string; deviceId: string }>({
      query: ({ id, deviceId }) => ({
        url: `/retail/users/${id}/devices/${deviceId}/revoke`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'Devices', id }],
    }),

    getLoginLogs: builder.query<ApiResponse<LoginLog[]>, string>({
      query: (id) => `/retail/users/${id}/login-logs`,
      providesTags: (_result, _error, id) => [{ type: 'LoginLogs', id }],
    }),

    getPortfolios: builder.query<ApiResponse<PortfolioRecord[]>, string>({
      query: (id) => `/retail/users/${id}/portfolios`,
      providesTags: (_result, _error, id) => [{ type: 'Portfolios', id }],
    }),

    getPortfolioById: builder.query<ApiResponse<PortfolioRecord>, { id: string; portfolioId: string }>({
      query: ({ id, portfolioId }) => `/retail/users/${id}/portfolios/${portfolioId}`,
    }),

    getSecurityQuestions: builder.query<ApiResponse<SecurityQuestion[]>, string>({
      query: (id) => `/retail/users/${id}/security-questions`,
      providesTags: (_result, _error, id) => [{ type: 'SecurityQuestions', id }],
    }),

    // ── Symplus ──────────────────────────────────────────────────────────────
    pullSymplusByCustomerId: builder.query<ApiResponse<SymplusCustomer>, string>({
      query: (customerId) => `/retail/users/pull-by-customer-id/${encodeURIComponent(customerId)}`,
    }),

    pullSymplusUser: builder.query<ApiResponse<SymplusCustomer>, string>({
      query: (id) => `/retail/users/${id}/symplus`,
      providesTags: (_result, _error, id) => [{ type: 'SymplusUser', id }],
    }),

    updateSymplusCustomer: builder.mutation<ApiResponse<unknown>, { id: string; body: UpdateSymplusRetailCustomerRequest }>({
      query: ({ id, body }) => ({
        url: `/retail/users/${id}/symplus`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'SymplusUser', id },
        { type: 'RetailUser', id },
        { type: 'UserKyc', id },
      ],
    }),

    getSymplusNetworth: builder.query<ApiResponse<SymplusNetworth>, string>({
      query: (id) => `/retail/users/${id}/networth`,
      providesTags: (_result, _error, id) => [{ type: 'SymplusNetworth', id }],
    }),

    getSymplusPosition: builder.query<ApiResponse<SymplusPosition>, string>({
      query: (id) => `/retail/users/${id}/position`,
      providesTags: (_result, _error, id) => [{ type: 'SymplusPosition', id }],
    }),

    // ── Bonds ────────────────────────────────────────────────────────────────
    getUserBonds: builder.query<ApiResponse<BondHolding[]>, string>({
      query: (id) => `/retail/users/${id}/bonds`,
      providesTags: (_result, _error, id) => [{ type: 'Bonds', id }],
    }),

    getUserBondByOrderNumber: builder.query<ApiResponse<BondHolding>, { id: string; orderNumber: string }>({
      query: ({ id, orderNumber }) => `/retail/users/${id}/bonds/${orderNumber}`,
    }),

    // ── Fixed Returns ────────────────────────────────────────────────────────
    getUserFixedReturns: builder.query<ApiResponse<FixedReturnItem[]>, string>({
      query: (id) => `/retail/users/${id}/fixed-returns`,
      providesTags: (_result, _error, id) => [{ type: 'FixedReturns', id }],
    }),

    getUserFixedReturnById: builder.query<ApiResponse<FixedReturnItem>, { id: string; placementId: string }>({
      query: ({ id, placementId }) => `/retail/users/${id}/fixed-returns/${placementId}`,
    }),

    // ── Stocks ───────────────────────────────────────────────────────────────
    getUserStocks: builder.query<ApiResponse<StocksResponse>, string>({
      query: (id) => `/retail/users/${id}/stocks`,
      providesTags: (_result, _error, id) => [{ type: 'Stocks', id }],
    }),

    // ── Investment Portfolio Groups ──────────────────────────────────────────
    getPortfolioGroups: builder.query<ApiResponse<PortfolioGroup[]>, string>({
      query: (id) => `/retail/users/${id}/portfolio/groups`,
      providesTags: (_result, _error, id) => [{ type: 'PortfolioGroups', id }],
    }),

    getPortfolioGroupByCode: builder.query<ApiResponse<PortfolioGroup>, { id: string; code: string }>({
      query: ({ id, code }) => `/retail/users/${id}/portfolio/groups/${code}`,
    }),

    // ── PEP Reviews ──────────────────────────────────────────────────────────
    getPepReviews: builder.query<ApiResponse<PepReview[]>, { status?: string } | void>({
      query: (params) => {
        const queryParams = new URLSearchParams();
        if (params?.status && params.status !== 'All') queryParams.append('status', params.status);
        return `/retail/users/pep-reviews?${queryParams.toString()}`;
      },
      providesTags: ['PepReviews'],
    }),

    getPepReviewById: builder.query<ApiResponse<PepReview>, string>({
      query: (id) => `/retail/users/pep-reviews/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'PepReviews', id }],
    }),

    approvePepReview: builder.mutation<ApiResponse<unknown>, string>({
      query: (id) => ({
        url: `/retail/users/pep-reviews/${id}/approve`,
        method: 'POST',
      }),
      invalidatesTags: ['PepReviews'],
    }),

    rejectPepReview: builder.mutation<ApiResponse<unknown>, { id: string; body: { remarks: string } }>({
      query: ({ id, body }) => ({
        url: `/retail/users/pep-reviews/${id}/reject`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['PepReviews'],
    }),
  }),
});

export const {
  useGetLedgerSummaryQuery,
  useGetAwaitingApprovalQuery,
  useGetLedgerTransactionQuery,
  useApproveLedgerTransactionMutation,
  useRejectLedgerTransactionMutation,
  // Customers
  useGetRetailUsersQuery,
  useGetRetailUserByIdQuery,
  useGetRetailUserFullQuery,
  useLazyGetRetailUserByEmailQuery,
  useLazyGetRetailUserByPhoneQuery,
  useLazyGetRetailUserByBvnQuery,
  useLazyGetRetailUserByUsernameQuery,
  useLazyGetRetailUserByReferralCodeQuery,
  useLazyGetRetailUserByCashAccountQuery,
  useLazyGetRetailUserByCustomerIdQuery,
  useLazyGetRetailUserByVnubanQuery,
  useUpdateRetailProfileMutation,
  useBlockUserMutation,
  useSuspendUserMutation,
  useActivateUserMutation,
  useDeleteUserMutation,
  useResetPasswordMutation,
  useResetPinMutation,
  useUnlockLoginMutation,
  useDisableBiometricsMutation,
  useResetSecurityQuestionsMutation,
  useGetTransferBeneficiariesQuery,
  // KYC
  useGetPendingKycQuery,
  useGetRetailUserKycQuery,
  useUpdateRetailKycMutation,
  useGetKycDocumentsQuery,
  useGetKycDocumentByIdQuery,
  useLazyGetKycDocumentByIdQuery,
  useGetNextOfKinQuery,
  useApproveKycMutation,
  useRejectKycMutation,
  useApproveKycDocumentMutation,
  useRejectKycDocumentMutation,
  useGetIdentityValidationQuery,
  useGetRiskProfileQuery,
  // Cash Accounts
  useGetCashAccountsQuery,
  useCreateCashAccountMutation,
  // Mutual Funds
  useGetMutualFundHoldingsQuery,
  useLazyGetMutualFundHoldingsQuery,
  useGetMutualFundAccountQuery,
  useLazyGetMutualFundAccountQuery,
  useGetMutualFundTransactionsQuery,
  useLazyGetMutualFundTransactionsQuery,
  useGetMutualFundStatementQuery,
  useLazyGetMutualFundStatementQuery,
  useGetMutualFundPenaltyQuery,
  useLazyGetMutualFundPenaltyQuery,
  useGetMutualFundAccruedInterestQuery,
  useLazyGetMutualFundAccruedInterestQuery,
  // Wallet & Transactions
  useGetWalletQuery,
  useGetRetailWalletsQuery,
  useSuspendWalletMutation,
  useActivateWalletMutation,
  useGetLedgerTransactionsQuery,
  useGetLedgerTransactionByIdQuery,
  // Virtual Accounts
  useGetVirtualAccountQuery,
  useGetRetailVirtualAccountsQuery,
  useGetVaInflowsQuery,
  useGetVaTransfersQuery,
  // Transfers & Banks
  useGetTransfersQuery,
  useGetPendingTransfersQuery,
  useGetTransferBanksQuery,
  useCreateTransferBankMutation,
  useUpdateTransferBankMutation,
  useDeleteTransferBankMutation,
  useGetTransferByRefQuery,
  useGetTransfersByUserIdQuery,
  useGetTransferByIdQuery,
  useQueryTransferStatusMutation,
  // Referrals, Devices, Logs, Portfolios, Security
  useGetReferralsQuery,
  useGetReferredByQuery,
  useGetDevicesQuery,
  useRevokeDeviceMutation,
  useGetLoginLogsQuery,
  useGetPortfoliosQuery,
  useGetPortfolioByIdQuery,
  useGetSecurityQuestionsQuery,
  // Symplus
  useLazyPullSymplusByCustomerIdQuery,
  usePullSymplusUserQuery,
  useUpdateSymplusCustomerMutation,
  useGetSymplusNetworthQuery,
  useGetSymplusPositionQuery,
  // Bonds
  useGetUserBondsQuery,
  useLazyGetUserBondsQuery,
  useGetUserBondByOrderNumberQuery,
  // Fixed Returns
  useGetUserFixedReturnsQuery,
  useLazyGetUserFixedReturnsQuery,
  useGetUserFixedReturnByIdQuery,
  // Stocks
  useGetUserStocksQuery,
  useLazyGetUserStocksQuery,
  // Investment Portfolio Groups
  useGetPortfolioGroupsQuery,
  useLazyGetPortfolioGroupsQuery,
  useGetPortfolioGroupByCodeQuery,
  // PEP Reviews
  useGetPepReviewsQuery,
  useGetPepReviewByIdQuery,
  useApprovePepReviewMutation,
  useRejectPepReviewMutation,
} = retailApi;
