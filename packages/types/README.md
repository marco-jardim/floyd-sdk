# @tormentalabs/floyd-types

[![npm version](https://img.shields.io/npm/v/@tormentalabs/floyd-types.svg)](https://www.npmjs.com/package/@tormentalabs/floyd-types)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

TypeScript type definitions for the Floyd Blockchain API.

## Installation

```bash
npm install @tormentalabs/floyd-types
```

## Usage

```typescript
import type { 
  Asset, 
  Wallet, 
  CreateAssetRequest,
  WebhookEvent,
  WebhookEventType 
} from '@tormentalabs/floyd-types';

// Use types for your API interactions
const asset: Asset = {
  id: 'uuid',
  name: 'My Bike',
  // ...
};
```

## Available Types

### Entities
- `Asset` - Vehicle/bike NFT entity
- `Wallet` - Custodial wallet
- `HistoryEvent` - Asset history event
- `Accessory` - Asset component/accessory

### Requests/Responses
- `CreateAssetRequest`, `UpdateAssetRequest`
- `TransferRequest`, `CustodialTransferRequest`
- `CreateWalletRequest`
- `PaginatedResponse<T>`, `PaginationOptions`

### Webhook Events
- `WebhookEvent`, `WebhookEventType`, `WebhookEventMap`
- `AssetCreatedEventData`, `AssetTransferredEventData`
- `AssetBlockchainConfirmedEventData`
- `WalletCreatedEventData`

### Configuration
- `FloydClientConfig`
- `RetryConfig`, `TimeoutConfig`, `CacheConfig`

## Related Packages

- [@tormentalabs/floyd-sdk](https://www.npmjs.com/package/@tormentalabs/floyd-sdk) - Main API client
- [@tormentalabs/floyd-webhooks](https://www.npmjs.com/package/@tormentalabs/floyd-webhooks) - Webhook handling
- [@tormentalabs/floyd-validators](https://www.npmjs.com/package/@tormentalabs/floyd-validators) - Document validators

## License

MIT
