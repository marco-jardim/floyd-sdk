# Floyd SDK

[![npm version](https://img.shields.io/npm/v/@tormentalabs/floyd-sdk.svg)](https://www.npmjs.com/package/@tormentalabs/floyd-sdk)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

Official Node.js SDK for the Floyd Blockchain API.

## Packages

| Package | Description |
|---------|-------------|
| [`@tormentalabs/floyd-sdk`](./packages/sdk) | Core API client with retry, caching, and pagination |
| [`@tormentalabs/floyd-webhooks`](./packages/webhooks) | Webhook signature verification and event handling |
| [`@tormentalabs/floyd-types`](./packages/types) | TypeScript type definitions |
| [`@tormentalabs/floyd-validators`](./packages/validators) | Brazilian document validators (CPF/CNPJ) |

## Requirements

- Node.js 24+
- pnpm 9+

## Installation

```bash
# Install the main SDK
npm install @tormentalabs/floyd-sdk

# For webhook handling
npm install @tormentalabs/floyd-webhooks
```

## Quick Start

### API Client

```typescript
import { Floyd } from '@tormentalabs/floyd-sdk';

const floyd = new Floyd({
  apiKey: process.env.FLOYD_API_KEY,
});

// Create an asset
const asset = await floyd.assets.create({
  name: 'My Bike',
  legalEntity: 'PF',
  document: '12345678901',
  chassisNumber: 'ABC123',
  serialNumber: 'SN-001',
  invoiceDate: '2025-01-15',
  mileage: 0,
});

// Wait for blockchain confirmation
const confirmed = await floyd.assets.waitForConfirmation(asset.id, {
  timeout: 120000,
  onProgress: (status) => console.log(`Status: ${status}`),
});

console.log(`Confirmed with tx: ${confirmed.blockchain.transactionHash}`);
```

### Pagination

```typescript
// Auto-pagination with async iterator
for await (const asset of floyd.assets.listAll({ limit: 100 })) {
  console.log(asset.name);
}

// Or collect all into an array
const allAssets = await floyd.assets.listAll().toArray();
```

### Webhooks

```typescript
import express from 'express';
import { WebhookHandler } from '@tormentalabs/floyd-webhooks';

const app = express();
const webhooks = new WebhookHandler({
  secret: process.env.FLOYD_WEBHOOK_SECRET,
});

webhooks.on('asset.created', async (event) => {
  console.log(`New asset: ${event.data.name}`);
});

webhooks.on('asset.blockchain.confirmed', async (event) => {
  console.log(`Confirmed: ${event.data.transactionHash}`);
});

app.post('/webhooks',
  express.raw({ type: 'application/json' }),
  async (req, res) => {
    try {
      const event = await webhooks.handleRequest(
        req.body,
        req.headers['x-floyd-signature']
      );
      res.json({ received: true });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }
);
```

## Configuration

```typescript
const floyd = new Floyd({
  apiKey: 'your-api-key',
  baseUrl: 'https://api.floyd.example.com', // optional
  
  // Retry configuration
  retry: {
    maxAttempts: 3,
    backoff: 'exponential',
    initialDelay: 1000,
    maxDelay: 30000,
  },
  
  // Timeouts
  timeout: {
    request: 30000,
  },
  
  // Caching (for GET requests)
  cache: {
    enabled: true,
    ttl: 60000,
  },
  
  // Auto-generate idempotency keys
  idempotency: {
    autoGenerate: true,
  },
  
  // Debug mode
  debug: true,
});
```

## Development

```bash
# Install dependencies
pnpm install

# Build all packages
pnpm build

# Run tests
pnpm test

# Type checking
pnpm typecheck

# Lint
pnpm lint
```

## License

MIT
