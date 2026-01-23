/**
 * @floyd/types - TypeScript type definitions for the Floyd Blockchain API
 * @packageDocumentation
 */

// =============================================================================
// COMMON TYPES
// =============================================================================

/** Legal entity type for asset ownership */
export type LegalEntity = 'PF' | 'PJ';

/** Blockchain transaction status */
export type BlockchainStatus = 'pending' | 'processing' | 'confirmed' | 'failed' | 'skipped';

/** Ethereum address (0x-prefixed, 42 characters) */
export type EthereumAddress = `0x${string}`;

/** UUID v4 string */
export type UUID = string;

/** ISO 8601 date string (YYYY-MM-DD) */
export type ISODate = string;

/** ISO 8601 datetime string */
export type ISODateTime = string;

// =============================================================================
// ASSET TYPES
// =============================================================================

/** Accessory/component attached to an asset */
export interface Accessory {
  id: string;
  name: string;
  serialNumber?: string;
  attachedAt: ISODateTime;
}

/** Blockchain synchronization details */
export interface BlockchainInfo {
  status: BlockchainStatus;
  attempts: number;
  lastError: string | null;
  transactionHash: string | null;
  tokenId: string | null;
  confirmedAt: ISODateTime | null;
}

/** Asset entity representing a vehicle/bike NFT */
export interface Asset {
  id: UUID;
  tokenId: string | null;
  name: string;
  legalEntity: LegalEntity;
  document: string;
  chassisNumber: string;
  serialNumber: string;
  invoiceDate: ISODate;
  mileage: number;
  owner: EthereumAddress | null;
  uri: string | null;
  notes: string | null;
  accessories: Accessory[];
  blockchain: BlockchainInfo;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

/** Request payload for creating an asset */
export interface CreateAssetRequest {
  name: string;
  legalEntity: LegalEntity;
  document: string;
  chassisNumber: string;
  serialNumber: string;
  invoiceDate: ISODate;
  mileage: number;
  owner?: EthereumAddress;
  uri?: string;
  notes?: string;
  accessories?: Array<{
    id: string;
    name: string;
    serialNumber?: string;
  }>;
}

/** Request payload for updating an asset */
export interface UpdateAssetRequest {
  name?: string;
  mileage?: number;
  notes?: string;
  uri?: string;
}

/** Request payload for transferring asset ownership */
export interface TransferRequest {
  name: string;
  legalEntity: LegalEntity;
  document: string;
  idempotencyKey?: string;
}

/** Request payload for custodial transfer */
export interface CustodialTransferRequest {
  toUserId: UUID;
  idempotencyKey: string;
}

/** Response for async operations (202 Accepted) */
export interface AsyncOperationResponse {
  message: string;
  assetId: UUID;
  transferId?: UUID;
  transferStatus?: string;
  idempotencyKey?: string;
}

/** Asset verification result */
export interface AssetVerification {
  assetId: UUID;
  verified: boolean;
  onChain: boolean;
  tokenId: string | null;
  owner: EthereumAddress | null;
  transactionHash: string | null;
  discrepancies: string[];
}

// =============================================================================
// HISTORY TYPES
// =============================================================================

/** Event types for asset history */
export type HistoryEventType =
  | 'CREATED'
  | 'UPDATED'
  | 'TRANSFERRED'
  | 'MINTED'
  | 'ACCESSORY_ATTACHED'
  | 'ACCESSORY_DETACHED'
  | 'WALLET_LINKED'
  | 'DELETED';

/** History event entry */
export interface HistoryEvent {
  id: UUID;
  assetId: UUID;
  eventType: HistoryEventType;
  timestamp: ISODateTime;
  actor: string;
  changes: Record<string, { from: unknown; to: unknown }>;
  metadata: Record<string, unknown>;
}

/** Filters for history search */
export interface HistorySearchFilters {
  assetId?: UUID;
  eventType?: HistoryEventType;
  fromDate?: ISODate;
  toDate?: ISODate;
  actor?: string;
}

// =============================================================================
// WALLET TYPES
// =============================================================================

/** Wallet status */
export type WalletStatus = 'active' | 'suspended' | 'revoked';

/** Custodial wallet */
export interface Wallet {
  userId: UUID;
  address: EthereumAddress;
  status: WalletStatus;
  metadata: {
    label?: string;
    purpose?: string;
  };
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

/** Request payload for creating a wallet */
export interface CreateWalletRequest {
  userId: UUID;
  metadata?: {
    label?: string;
    purpose?: string;
  };
}

/** Wallet balance response */
export interface WalletBalance {
  userId: UUID;
  address: EthereumAddress;
  balance: string;
  balanceWei: string;
}

/** Request for signing a message (EIP-191) */
export interface SignMessageRequest {
  message: string;
}

/** Request for signing typed data (EIP-712) */
export interface SignTypedDataRequest {
  domain: {
    name?: string;
    version?: string;
    chainId?: number;
    verifyingContract?: EthereumAddress;
  };
  types: Record<string, Array<{ name: string; type: string }>>;
  value: Record<string, unknown>;
}

/** Signature response */
export interface SignatureResponse {
  signature: string;
  address: EthereumAddress;
}

// =============================================================================
// BLOCKCHAIN TYPES
// =============================================================================

/** Blockchain connection status */
export interface BlockchainStatusResponse {
  connected: boolean;
  network: string;
  chainId: number;
  latestBlock: number;
  contractAddress: EthereumAddress;
  contractVersion: string;
}

// =============================================================================
// PAGINATION TYPES
// =============================================================================

/** Pagination metadata */
export interface PaginationMeta {
  limit: number;
  returned: number;
  nextToken: string | null;
  hasNext: boolean;
}

/** Paginated response wrapper */
export interface PaginatedResponse<T> {
  items: T[];
  pagination: PaginationMeta;
  filters?: Record<string, unknown>;
}

/** Pagination options for list requests */
export interface PaginationOptions {
  limit?: number;
  nextToken?: string;
}

// =============================================================================
// ERROR TYPES
// =============================================================================

/** Validation error detail */
export interface ValidationErrorDetail {
  message: string;
  path: string[];
  type: string;
}

/** API error response */
export interface APIErrorResponse {
  error: string;
  code?: string;
  statusCode?: number;
  details?: ValidationErrorDetail[];
}

// =============================================================================
// WEBHOOK EVENT TYPES
// =============================================================================

/** All webhook event types */
export type WebhookEventType =
  | 'asset.created'
  | 'asset.updated'
  | 'asset.deleted'
  | 'asset.transferred'
  | 'asset.blockchain.pending'
  | 'asset.blockchain.processing'
  | 'asset.blockchain.confirmed'
  | 'asset.blockchain.failed'
  | 'asset.accessory.attached'
  | 'asset.accessory.detached'
  | 'wallet.created'
  | 'wallet.suspended'
  | 'wallet.activated'
  | 'wallet.revoked';

/** Base webhook event structure */
export interface WebhookEvent<T extends WebhookEventType = WebhookEventType, D = unknown> {
  id: UUID;
  type: T;
  data: D;
  createdAt: ISODateTime;
  apiVersion: string;
}

/** Asset created event data */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface AssetCreatedEventData extends Asset {}

/** Asset updated event data */
export interface AssetUpdatedEventData extends Asset {
  changes: Record<string, { from: unknown; to: unknown }>;
}

/** Asset transferred event data */
export interface AssetTransferredEventData extends Asset {
  previousOwner: EthereumAddress | null;
  previousDocument: string;
  transferId: UUID;
}

/** Asset blockchain confirmed event data */
export interface AssetBlockchainConfirmedEventData {
  assetId: UUID;
  tokenId: string;
  transactionHash: string;
  blockNumber: number;
  owner: EthereumAddress;
}

/** Asset blockchain failed event data */
export interface AssetBlockchainFailedEventData {
  assetId: UUID;
  error: string;
  attempts: number;
}

/** Wallet created event data */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface WalletCreatedEventData extends Wallet {}

// Type-safe event mapping
export interface WebhookEventMap {
  'asset.created': WebhookEvent<'asset.created', AssetCreatedEventData>;
  'asset.updated': WebhookEvent<'asset.updated', AssetUpdatedEventData>;
  'asset.deleted': WebhookEvent<'asset.deleted', { assetId: UUID }>;
  'asset.transferred': WebhookEvent<'asset.transferred', AssetTransferredEventData>;
  'asset.blockchain.pending': WebhookEvent<'asset.blockchain.pending', { assetId: UUID }>;
  'asset.blockchain.processing': WebhookEvent<'asset.blockchain.processing', { assetId: UUID }>;
  'asset.blockchain.confirmed': WebhookEvent<
    'asset.blockchain.confirmed',
    AssetBlockchainConfirmedEventData
  >;
  'asset.blockchain.failed': WebhookEvent<
    'asset.blockchain.failed',
    AssetBlockchainFailedEventData
  >;
  'asset.accessory.attached': WebhookEvent<
    'asset.accessory.attached',
    { assetId: UUID; accessory: Accessory }
  >;
  'asset.accessory.detached': WebhookEvent<
    'asset.accessory.detached',
    { assetId: UUID; accessoryId: string }
  >;
  'wallet.created': WebhookEvent<'wallet.created', WalletCreatedEventData>;
  'wallet.suspended': WebhookEvent<'wallet.suspended', { userId: UUID }>;
  'wallet.activated': WebhookEvent<'wallet.activated', { userId: UUID }>;
  'wallet.revoked': WebhookEvent<'wallet.revoked', { userId: UUID }>;
}

// =============================================================================
// CLIENT CONFIGURATION TYPES
// =============================================================================

/** Retry configuration */
export interface RetryConfig {
  maxAttempts?: number;
  backoff?: 'exponential' | 'linear' | 'fixed';
  initialDelay?: number;
  maxDelay?: number;
  retryOn?: number[];
}

/** Timeout configuration */
export interface TimeoutConfig {
  request?: number;
  connect?: number;
}

/** Cache configuration */
export interface CacheConfig {
  enabled?: boolean;
  ttl?: number;
  maxSize?: number;
  methods?: Array<'GET'>;
}

/** Idempotency configuration */
export interface IdempotencyConfig {
  autoGenerate?: boolean;
  headerName?: string;
  keyPrefix?: string;
}

/** Request hooks */
export interface RequestHooks {
  beforeRequest?: Array<(request: Request) => Request | Promise<Request>>;
  afterResponse?: Array<(response: Response) => Response | Promise<Response>>;
  onError?: Array<(error: Error) => void>;
}

/** Floyd client configuration */
export interface FloydClientConfig {
  apiKey: string;
  baseUrl?: string;
  retry?: RetryConfig;
  timeout?: TimeoutConfig;
  cache?: CacheConfig;
  idempotency?: IdempotencyConfig;
  hooks?: RequestHooks;
  debug?: boolean;
  logger?: Pick<Console, 'log' | 'warn' | 'error' | 'debug'>;
}

/** Request options for individual API calls */
export interface RequestOptions {
  signal?: AbortSignal;
  idempotencyKey?: string;
  timeout?: number;
  skipCache?: boolean;
}
