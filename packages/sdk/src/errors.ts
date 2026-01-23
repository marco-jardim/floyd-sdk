/**
 * Custom error classes for Floyd SDK
 * Mensagens em português com contexto e dicas de troubleshooting
 */

import type { ValidationErrorDetail, APIErrorResponse } from '@tormentalabs/floyd-types';

// =============================================================================
// TRANSLATION MAP - API errors to Portuguese
// =============================================================================

const ERROR_TRANSLATIONS: Record<string, string> = {
  // Authentication
  'Authentication failed': 'Falha na autenticação. Verifique sua API Key.',
  'Invalid API key': 'API Key inválida. Verifique se a chave está correta e ativa.',
  'API key expired': 'API Key expirada. Gere uma nova chave no painel.',
  'Missing API key': 'API Key não fornecida. Configure a variável FLOYD_API_KEY.',
  
  // Authorization
  'Access denied': 'Acesso negado. Sua API Key não tem permissão para esta operação.',
  'Forbidden': 'Operação não permitida. Verifique o escopo da sua API Key.',
  'Insufficient permissions': 'Permissões insuficientes. Contate o administrador.',
  
  // Not found
  'Asset not found': 'Ativo não encontrado. Verifique se o ID está correto.',
  'Wallet not found': 'Carteira não encontrada. O usuário pode não ter carteira criada.',
  'Resource not found': 'Recurso não encontrado. Verifique o ID informado.',
  'User not found': 'Usuário não encontrado.',
  
  // Validation
  'Validation failed': 'Dados inválidos. Verifique os campos obrigatórios.',
  'Invalid document': 'Documento inválido. Verifique CPF/CNPJ.',
  'Invalid CPF': 'CPF inválido. Deve conter 11 dígitos válidos.',
  'Invalid CNPJ': 'CNPJ inválido. Deve conter 14 dígitos válidos.',
  
  // Wallet
  'Wallet already exists': 'Carteira já existe para este usuário.',
  'Wallet suspended': 'Carteira suspensa. Contate o suporte.',
  'Wallet revoked': 'Carteira revogada permanentemente.',
  
  // Transfer
  'Transfer in progress': 'Transferência já em andamento. Aguarde a conclusão.',
  'Asset not minted': 'Ativo ainda não foi mintado na blockchain.',
  'Cannot transfer': 'Não é possível transferir este ativo.',
  
  // Blockchain
  'Blockchain error': 'Erro na blockchain. Tente novamente em alguns minutos.',
  'Transaction failed': 'Transação falhou na blockchain.',
  'Insufficient funds': 'Saldo insuficiente para a operação.',
  'Nonce too low': 'Conflito de transação. Tente novamente.',
  
  // Rate limit
  'Rate limit exceeded': 'Limite de requisições excedido. Aguarde antes de tentar novamente.',
  'Too many requests': 'Muitas requisições. Reduza a frequência de chamadas.',
  
  // Server errors
  'Internal server error': 'Erro interno do servidor. Tente novamente ou contate o suporte.',
  'Service unavailable': 'Serviço temporariamente indisponível. Tente novamente em breve.',
  'Bad gateway': 'Erro de comunicação. Tente novamente.',
};

// =============================================================================
// TROUBLESHOOTING HINTS
// =============================================================================

const TROUBLESHOOTING_HINTS: Record<string, string[]> = {
  AUTHENTICATION_ERROR: [
    'Verifique se a API Key está correta',
    'Confirme que a chave não foi revogada',
    'Certifique-se de usar o header X-API-Key',
  ],
  AUTHORIZATION_ERROR: [
    'Verifique o escopo da sua API Key (read/write/admin)',
    'Confirme que a feature flag está habilitada',
    'Contate o administrador para ajustar permissões',
  ],
  NOT_FOUND: [
    'Verifique se o ID está correto',
    'Confirme que o recurso existe',
    'Use o método list() para encontrar IDs válidos',
  ],
  VALIDATION_ERROR: [
    'Revise os campos obrigatórios',
    'Use os validadores do SDK antes de enviar',
    'Consulte a documentação para formatos aceitos',
  ],
  RATE_LIMIT_EXCEEDED: [
    'Aguarde o tempo indicado em retryAfter',
    'Implemente backoff exponencial',
    'Reduza a frequência de requisições',
  ],
  TIMEOUT: [
    'Aumente o timeout na configuração',
    'Verifique sua conexão de internet',
    'A operação pode estar demorando - tente novamente',
  ],
  NETWORK_ERROR: [
    'Verifique sua conexão de internet',
    'Confirme que não há firewall bloqueando',
    'Teste se a URL da API está acessível',
  ],
  BLOCKCHAIN_ERROR: [
    'Aguarde alguns minutos e tente novamente',
    'Verifique o status em /blockchain/status',
    'Operações blockchain podem demorar até 2 minutos',
  ],
};

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

/**
 * Translate API error message to Portuguese
 */
function translateError(message: string): string {
  // Direct translation
  if (ERROR_TRANSLATIONS[message]) {
    return ERROR_TRANSLATIONS[message];
  }
  
  // Partial match translation
  for (const [key, translation] of Object.entries(ERROR_TRANSLATIONS)) {
    if (message.toLowerCase().includes(key.toLowerCase())) {
      return translation;
    }
  }
  
  return message;
}

/**
 * Get troubleshooting hints for an error code
 */
function getHints(code: string): string[] {
  return TROUBLESHOOTING_HINTS[code] ?? [];
}

/**
 * Format hints as a string
 */
function formatHints(hints: string[]): string {
  if (hints.length === 0) return '';
  return '\n\nDicas:\n' + hints.map(h => `  • ${h}`).join('\n');
}

// =============================================================================
// ERROR CONTEXT
// =============================================================================

export interface ErrorContext {
  /** Resource type (asset, wallet, etc) */
  resource?: string;
  /** Resource ID */
  resourceId?: string;
  /** HTTP method */
  method?: string;
  /** API path */
  path?: string;
  /** Original API message */
  originalMessage?: string;
}

// =============================================================================
// BASE ERROR CLASS
// =============================================================================

/**
 * Base error class for all Floyd SDK errors
 */
export class FloydError extends Error {
  public readonly code: string;
  public readonly statusCode: number | undefined;
  public readonly hints: string[];
  public readonly context: ErrorContext;

  constructor(
    message: string,
    code: string,
    statusCode?: number,
    options?: ErrorOptions & { context?: ErrorContext }
  ) {
    const hints = getHints(code);
    const fullMessage = message + formatHints(hints);
    
    super(fullMessage, options);
    this.name = 'FloydError';
    this.code = code;
    this.statusCode = statusCode;
    this.hints = hints;
    this.context = options?.context ?? {};

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }

  /** Get short message without hints */
  get shortMessage(): string {
    return this.message.split('\n\nDicas:')[0] ?? this.message;
  }

  /** Check if error has troubleshooting hints */
  get hasHints(): boolean {
    return this.hints.length > 0;
  }
}

// =============================================================================
// API ERROR
// =============================================================================

/**
 * Error thrown when API request fails
 */
export class APIError extends FloydError {
  public readonly response: APIErrorResponse | undefined;

  constructor(
    message: string,
    statusCode: number,
    response?: APIErrorResponse,
    options?: ErrorOptions & { context?: ErrorContext }
  ) {
    const translatedMessage = translateError(message);
    super(translatedMessage, response?.code ?? 'API_ERROR', statusCode, {
      ...options,
      context: {
        ...options?.context,
        originalMessage: message !== translatedMessage ? message : undefined,
      },
    });
    this.name = 'APIError';
    this.response = response;
  }

  /** Check if error is a specific status code */
  is(statusCode: number): boolean {
    return this.statusCode === statusCode;
  }

  /** Check if error is a client error (4xx) */
  get isClientError(): boolean {
    return this.statusCode !== undefined && this.statusCode >= 400 && this.statusCode < 500;
  }

  /** Check if error is a server error (5xx) */
  get isServerError(): boolean {
    return this.statusCode !== undefined && this.statusCode >= 500;
  }
}

// =============================================================================
// VALIDATION ERROR
// =============================================================================

/**
 * Error thrown when request validation fails
 */
export class ValidationError extends FloydError {
  public readonly details: ValidationErrorDetail[];

  constructor(
    message: string,
    details: ValidationErrorDetail[],
    options?: ErrorOptions & { context?: ErrorContext }
  ) {
    const fieldList = details.map(d => d.path.join('.')).join(', ');
    const translatedMessage = translateError(message);
    const fullMessage = `${translatedMessage} Campos com erro: ${fieldList}`;
    
    super(fullMessage, 'VALIDATION_ERROR', 400, options);
    this.name = 'ValidationError';
    this.details = details;
  }

  /** Get all error messages as array */
  get messages(): string[] {
    return this.details.map((d) => d.message);
  }

  /** Get formatted field errors */
  get fieldErrors(): Record<string, string> {
    const errors: Record<string, string> = {};
    for (const detail of this.details) {
      const path = detail.path.join('.');
      errors[path] = detail.message;
    }
    return errors;
  }

  /** Check if a specific field has an error */
  hasFieldError(fieldPath: string): boolean {
    return this.details.some((d) => d.path.join('.') === fieldPath);
  }

  /** Get errors for a specific field */
  getFieldErrors(fieldPath: string): ValidationErrorDetail[] {
    return this.details.filter((d) => d.path.join('.') === fieldPath);
  }

  /** Get user-friendly summary */
  get summary(): string {
    return this.details
      .map(d => `• ${d.path.join('.')}: ${d.message}`)
      .join('\n');
  }
}

// =============================================================================
// AUTHENTICATION ERROR
// =============================================================================

/**
 * Error thrown when authentication fails
 */
export class AuthenticationError extends FloydError {
  constructor(
    message: string = 'Authentication failed',
    options?: ErrorOptions & { context?: ErrorContext }
  ) {
    const translatedMessage = translateError(message);
    super(translatedMessage, 'AUTHENTICATION_ERROR', 401, options);
    this.name = 'AuthenticationError';
  }
}

// =============================================================================
// AUTHORIZATION ERROR
// =============================================================================

/**
 * Error thrown when authorization fails
 */
export class AuthorizationError extends FloydError {
  constructor(
    message: string = 'Access denied',
    options?: ErrorOptions & { context?: ErrorContext }
  ) {
    const translatedMessage = translateError(message);
    super(translatedMessage, 'AUTHORIZATION_ERROR', 403, options);
    this.name = 'AuthorizationError';
  }
}

// =============================================================================
// NOT FOUND ERROR
// =============================================================================

/**
 * Error thrown when resource is not found
 */
export class NotFoundError extends FloydError {
  public readonly resourceType: string | undefined;
  public readonly resourceId: string | undefined;

  constructor(
    message: string = 'Resource not found',
    resourceType?: string,
    resourceId?: string,
    options?: ErrorOptions & { context?: ErrorContext }
  ) {
    const translatedMessage = translateError(message);
    const contextMessage = resourceType && resourceId
      ? `${translatedMessage} (${resourceType}: ${resourceId})`
      : translatedMessage;
    
    super(contextMessage, 'NOT_FOUND', 404, {
      ...options,
      context: {
        ...options?.context,
        resource: resourceType,
        resourceId,
      },
    });
    this.name = 'NotFoundError';
    this.resourceType = resourceType;
    this.resourceId = resourceId;
  }
}

// =============================================================================
// RATE LIMIT ERROR
// =============================================================================

/**
 * Error thrown when rate limit is exceeded
 */
export class RateLimitError extends FloydError {
  public readonly retryAfter: number | undefined;

  constructor(
    message: string = 'Rate limit exceeded',
    retryAfter?: number,
    options?: ErrorOptions & { context?: ErrorContext }
  ) {
    const translatedMessage = translateError(message);
    const retryMessage = retryAfter
      ? `${translatedMessage} Tente novamente em ${retryAfter} segundos.`
      : translatedMessage;
    
    super(retryMessage, 'RATE_LIMIT_EXCEEDED', 429, options);
    this.name = 'RateLimitError';
    this.retryAfter = retryAfter;
  }
}

// =============================================================================
// TIMEOUT ERROR
// =============================================================================

/**
 * Error thrown when request times out
 */
export class TimeoutError extends FloydError {
  public readonly timeout: number;

  constructor(timeout: number, options?: ErrorOptions & { context?: ErrorContext }) {
    const seconds = (timeout / 1000).toFixed(1);
    super(
      `Tempo esgotado após ${seconds}s. A operação pode estar demorando mais que o esperado.`,
      'TIMEOUT',
      undefined,
      options
    );
    this.name = 'TimeoutError';
    this.timeout = timeout;
  }
}

// =============================================================================
// NETWORK ERROR
// =============================================================================

/**
 * Error thrown when network request fails
 */
export class NetworkError extends FloydError {
  constructor(
    message: string = 'Network request failed',
    options?: ErrorOptions & { context?: ErrorContext }
  ) {
    super(
      `Falha na conexão de rede: ${message}. Verifique sua internet e tente novamente.`,
      'NETWORK_ERROR',
      undefined,
      options
    );
    this.name = 'NetworkError';
  }
}

// =============================================================================
// ABORT ERROR
// =============================================================================

/**
 * Error thrown when request is aborted
 */
export class AbortError extends FloydError {
  constructor(
    _message: string = 'Request was aborted',
    options?: ErrorOptions & { context?: ErrorContext }
  ) {
    super('Operação cancelada pelo usuário.', 'ABORTED', undefined, options);
    this.name = 'AbortError';
  }
}

// =============================================================================
// CONFIGURATION ERROR
// =============================================================================

/**
 * Error thrown when configuration is invalid
 */
export class ConfigurationError extends FloydError {
  constructor(message: string, options?: ErrorOptions & { context?: ErrorContext }) {
    super(
      `Erro de configuração: ${message}`,
      'CONFIGURATION_ERROR',
      undefined,
      options
    );
    this.name = 'ConfigurationError';
  }
}

// =============================================================================
// CONFLICT ERROR
// =============================================================================

/**
 * Error thrown when there's a resource conflict (409)
 */
export class ConflictError extends FloydError {
  constructor(
    message: string = 'Resource conflict',
    options?: ErrorOptions & { context?: ErrorContext }
  ) {
    const translatedMessage = translateError(message);
    super(translatedMessage, 'CONFLICT', 409, options);
    this.name = 'ConflictError';
  }
}

// =============================================================================
// BLOCKCHAIN ERROR
// =============================================================================

/**
 * Error thrown when blockchain operation fails
 */
export class BlockchainError extends FloydError {
  public readonly transactionHash: string | undefined;

  constructor(
    message: string,
    transactionHash?: string,
    options?: ErrorOptions & { context?: ErrorContext }
  ) {
    const translatedMessage = translateError(message);
    const txMessage = transactionHash
      ? `${translatedMessage} (TX: ${transactionHash.slice(0, 10)}...)`
      : translatedMessage;
    
    super(txMessage, 'BLOCKCHAIN_ERROR', 500, options);
    this.name = 'BlockchainError';
    this.transactionHash = transactionHash;
  }
}

// =============================================================================
// ERROR FACTORY
// =============================================================================

/**
 * Create appropriate error from API response with context
 */
export function createErrorFromResponse(
  statusCode: number,
  response?: APIErrorResponse,
  context?: ErrorContext,
  options?: ErrorOptions
): FloydError {
  const message = response?.error ?? `Requisição falhou com status ${statusCode}`;
  const fullOptions = { ...options, context };

  switch (statusCode) {
    case 400:
      if (response?.details) {
        return new ValidationError(message, response.details, fullOptions);
      }
      return new APIError(message, statusCode, response, fullOptions);

    case 401:
      return new AuthenticationError(message, fullOptions);

    case 403:
      return new AuthorizationError(message, fullOptions);

    case 404:
      return new NotFoundError(
        message,
        context?.resource,
        context?.resourceId,
        fullOptions
      );

    case 409:
      return new ConflictError(message, fullOptions);

    case 429:
      return new RateLimitError(message, undefined, fullOptions);

    case 500:
    case 502:
    case 503:
    case 504:
      // Check if it's a blockchain-related error
      if (message.toLowerCase().includes('blockchain') ||
          message.toLowerCase().includes('transaction') ||
          message.toLowerCase().includes('nonce') ||
          message.toLowerCase().includes('gas')) {
        return new BlockchainError(message, undefined, fullOptions);
      }
      return new APIError(message, statusCode, response, fullOptions);

    default:
      return new APIError(message, statusCode, response, fullOptions);
  }
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Check if an error is a Floyd SDK error
 */
export function isFloydError(error: unknown): error is FloydError {
  return error instanceof FloydError;
}

/**
 * Check if an error is retryable
 */
export function isRetryableError(error: unknown): boolean {
  if (error instanceof RateLimitError) return true;
  if (error instanceof TimeoutError) return true;
  if (error instanceof NetworkError) return true;
  if (error instanceof APIError && error.isServerError) return true;
  return false;
}

/**
 * Get user-friendly error message
 */
export function getUserMessage(error: unknown): string {
  if (error instanceof FloydError) {
    return error.shortMessage;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'Ocorreu um erro inesperado. Tente novamente.';
}
