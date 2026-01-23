# AGENTS.md - Floyd SDK

Guidelines for AI coding agents working in this repository.

**Repository:** https://github.com/marco-jardim/floyd-sdk

## Project Overview

Official Node.js SDK for the Floyd Blockchain API. Monorepo containing multiple packages for API client, webhooks, types, and validators.

**Stack:** Node.js 24+, TypeScript 5.7+, pnpm workspaces
**npm:** [@tormentalabs/floyd-sdk](https://www.npmjs.com/package/@tormentalabs/floyd-sdk), [@tormentalabs/floyd-webhooks](https://www.npmjs.com/package/@tormentalabs/floyd-webhooks)

## Commands

```bash
# Install
pnpm install

# Build all packages
pnpm build

# Test all packages
pnpm test
pnpm test:coverage

# Lint & format
pnpm lint
pnpm lint:fix
pnpm format

# Type checking
pnpm typecheck

# Clean build artifacts
pnpm clean

# Build single package
pnpm --filter @floyd/sdk build
pnpm --filter @floyd/webhooks test
```

## Package Structure

```
packages/
├── types/          # @floyd/types - Shared TypeScript definitions
├── validators/     # @floyd/validators - CPF/CNPJ validation
├── sdk/            # @floyd/sdk - Core API client
└── webhooks/       # @floyd/webhooks - Webhook handling
```

## Code Style

### Language & Modules

- **TypeScript** with strict mode enabled
- **ES Modules only** - use `import`/`export`
- Node.js 24+ with `"type": "module"`
- Target ES2024

### Naming Conventions

| Type       | Convention           | Example                        |
| ---------- | -------------------- | ------------------------------ |
| Files      | kebab-case           | `asset-client.ts`              |
| Functions  | camelCase            | `createAsset`, `validateCpf`   |
| Constants  | SCREAMING_SNAKE_CASE | `DEFAULT_TIMEOUT`, `MAX_RETRY` |
| Classes    | PascalCase           | `FloydClient`, `WebhookHandler`|
| Interfaces | PascalCase           | `Asset`, `CreateAssetRequest`  |
| Types      | PascalCase           | `LegalEntity`, `EventType`     |

### Export Pattern

```typescript
// Named exports (preferred)
export { FloydClient } from './client.js';
export type { Asset, Wallet } from './types.js';

// Default export for main entry
export { FloydClient as default } from './client.js';
```

### Error Handling

```typescript
// Custom error classes with cause chain
export class FloydError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly statusCode?: number,
    options?: ErrorOptions
  ) {
    super(message, options);
    this.name = 'FloydError';
  }
}

// Always wrap external errors
try {
  await fetch(url);
} catch (err) {
  throw new FloydError('Network request failed', 'NETWORK_ERROR', undefined, { cause: err });
}
```

## Testing (Vitest)

```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest';

describe('FloydClient', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should create asset', async () => {
    const client = new FloydClient({ apiKey: 'test' });
    // ...
  });
});
```

- Use `vi.fn()`, `vi.mock()`, `vi.spyOn()`
- Test files: `*.test.ts` in `src/` alongside source
- Mock HTTP calls, never hit real API in tests

## Package Dependencies

```
@floyd/types      <- no dependencies (leaf)
@floyd/validators <- @floyd/types
@floyd/sdk        <- @floyd/types, @floyd/validators
@floyd/webhooks   <- @floyd/types
```

## Key Patterns

1. **Immutable config** - Client options frozen after construction
2. **Builder pattern** - Fluent query building for list operations
3. **Async iterators** - Auto-pagination with `for await`
4. **Abort signals** - All async methods accept `AbortSignal`
5. **Idempotency** - Auto-generate keys for mutating operations
