/**
 * @floyd/validators - Brazilian document validators for Floyd SDK
 * @packageDocumentation
 */

import type { LegalEntity } from '@tormentalabs/floyd-types';

// =============================================================================
// CPF VALIDATION
// =============================================================================

/**
 * CPF validator with formatting utilities
 */
export const cpf = {
  /**
   * Validate a CPF number
   * @param value - CPF string (formatted or unformatted)
   * @returns true if valid, false otherwise
   */
  validate(value: string): boolean {
    const digits = unformat(value);

    if (digits.length !== 11) return false;
    if (/^(\d)\1+$/.test(digits)) return false; // All same digits

    // First check digit
    let sum = 0;
    for (let i = 0; i < 9; i++) {
      sum += parseInt(digits[i]!, 10) * (10 - i);
    }
    let remainder = (sum * 10) % 11;
    if (remainder === 10 || remainder === 11) remainder = 0;
    if (remainder !== parseInt(digits[9]!, 10)) return false;

    // Second check digit
    sum = 0;
    for (let i = 0; i < 10; i++) {
      sum += parseInt(digits[i]!, 10) * (11 - i);
    }
    remainder = (sum * 10) % 11;
    if (remainder === 10 || remainder === 11) remainder = 0;
    if (remainder !== parseInt(digits[10]!, 10)) return false;

    return true;
  },

  /**
   * Format CPF as XXX.XXX.XXX-XX
   * @param value - Unformatted CPF digits
   * @returns Formatted CPF string
   */
  format(value: string): string {
    const digits = unformat(value).padStart(11, '0');
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9, 11)}`;
  },

  /**
   * Remove formatting from CPF
   * @param value - Formatted or unformatted CPF
   * @returns Digits only
   */
  unformat(value: string): string {
    return unformat(value);
  },

  /**
   * Generate a random valid CPF (for testing)
   * @returns Valid CPF string (unformatted)
   */
  generate(): string {
    const randomDigits = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10));

    // First check digit
    let sum = 0;
    for (let i = 0; i < 9; i++) {
      sum += randomDigits[i]! * (10 - i);
    }
    let remainder = (sum * 10) % 11;
    if (remainder === 10 || remainder === 11) remainder = 0;
    randomDigits.push(remainder);

    // Second check digit
    sum = 0;
    for (let i = 0; i < 10; i++) {
      sum += randomDigits[i]! * (11 - i);
    }
    remainder = (sum * 10) % 11;
    if (remainder === 10 || remainder === 11) remainder = 0;
    randomDigits.push(remainder);

    return randomDigits.join('');
  },
};

// =============================================================================
// CNPJ VALIDATION
// =============================================================================

/**
 * CNPJ validator with formatting utilities
 */
export const cnpj = {
  /**
   * Validate a CNPJ number
   * @param value - CNPJ string (formatted or unformatted)
   * @returns true if valid, false otherwise
   */
  validate(value: string): boolean {
    const digits = unformat(value);

    if (digits.length !== 14) return false;
    if (/^(\d)\1+$/.test(digits)) return false; // All same digits

    // First check digit
    const weights1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    let sum = 0;
    for (let i = 0; i < 12; i++) {
      sum += parseInt(digits[i]!, 10) * weights1[i]!;
    }
    let remainder = sum % 11;
    const firstCheck = remainder < 2 ? 0 : 11 - remainder;
    if (firstCheck !== parseInt(digits[12]!, 10)) return false;

    // Second check digit
    const weights2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    sum = 0;
    for (let i = 0; i < 13; i++) {
      sum += parseInt(digits[i]!, 10) * weights2[i]!;
    }
    remainder = sum % 11;
    const secondCheck = remainder < 2 ? 0 : 11 - remainder;
    if (secondCheck !== parseInt(digits[13]!, 10)) return false;

    return true;
  },

  /**
   * Format CNPJ as XX.XXX.XXX/XXXX-XX
   * @param value - Unformatted CNPJ digits
   * @returns Formatted CNPJ string
   */
  format(value: string): string {
    const digits = unformat(value).padStart(14, '0');
    return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12, 14)}`;
  },

  /**
   * Remove formatting from CNPJ
   * @param value - Formatted or unformatted CNPJ
   * @returns Digits only
   */
  unformat(value: string): string {
    return unformat(value);
  },

  /**
   * Generate a random valid CNPJ (for testing)
   * @returns Valid CNPJ string (unformatted)
   */
  generate(): string {
    const randomDigits = Array.from({ length: 12 }, () => Math.floor(Math.random() * 10));

    // First check digit
    const weights1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    let sum = 0;
    for (let i = 0; i < 12; i++) {
      sum += randomDigits[i]! * weights1[i]!;
    }
    let remainder = sum % 11;
    randomDigits.push(remainder < 2 ? 0 : 11 - remainder);

    // Second check digit
    const weights2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    sum = 0;
    for (let i = 0; i < 13; i++) {
      sum += randomDigits[i]! * weights2[i]!;
    }
    remainder = sum % 11;
    randomDigits.push(remainder < 2 ? 0 : 11 - remainder);

    return randomDigits.join('');
  },
};

// =============================================================================
// UNIFIED DOCUMENT VALIDATION
// =============================================================================

/**
 * Validate a document based on legal entity type
 * @param value - Document string (CPF or CNPJ)
 * @param legalEntity - Optional legal entity type to validate against
 * @returns true if valid, false otherwise
 */
export function validateDocument(value: string, legalEntity?: LegalEntity): boolean {
  const digits = unformat(value);

  if (legalEntity === 'PF') {
    return cpf.validate(digits);
  }

  if (legalEntity === 'PJ') {
    return cnpj.validate(digits);
  }

  // Auto-detect based on length
  if (digits.length === 11) {
    return cpf.validate(digits);
  }

  if (digits.length === 14) {
    return cnpj.validate(digits);
  }

  return false;
}

/**
 * Detect document type from value
 * @param value - Document string
 * @returns 'PF' for CPF, 'PJ' for CNPJ, or null if invalid
 */
export function detectDocumentType(value: string): LegalEntity | null {
  const digits = unformat(value);

  if (digits.length === 11 && cpf.validate(digits)) {
    return 'PF';
  }

  if (digits.length === 14 && cnpj.validate(digits)) {
    return 'PJ';
  }

  return null;
}

/**
 * Format a document based on its type
 * @param value - Unformatted document digits
 * @param legalEntity - Optional legal entity type
 * @returns Formatted document string
 */
export function formatDocument(value: string, legalEntity?: LegalEntity): string {
  const digits = unformat(value);

  if (legalEntity === 'PF' || digits.length === 11) {
    return cpf.format(digits);
  }

  if (legalEntity === 'PJ' || digits.length === 14) {
    return cnpj.format(digits);
  }

  return digits;
}

/**
 * Remove formatting from a document
 * @param value - Formatted or unformatted document
 * @returns Digits only
 */
export function unformatDocument(value: string): string {
  return unformat(value);
}

// =============================================================================
// ETHEREUM ADDRESS VALIDATION
// =============================================================================

/**
 * Validate an Ethereum address
 * @param value - Ethereum address string
 * @returns true if valid format, false otherwise
 */
export function validateEthereumAddress(value: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(value);
}

/**
 * Normalize Ethereum address to checksummed format
 * @param value - Ethereum address string
 * @returns Checksummed address or original if invalid
 */
export function normalizeEthereumAddress(value: string): string {
  if (!validateEthereumAddress(value)) {
    return value;
  }
  // Note: For proper checksum, you'd need keccak256
  // This is a simplified lowercase normalization
  return value.toLowerCase();
}

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

/**
 * Remove all non-digit characters from a string
 * @param value - Input string
 * @returns Digits only
 */
function unformat(value: string): string {
  return value.replace(/\D/g, '');
}

// =============================================================================
// VALIDATORS NAMESPACE
// =============================================================================

/**
 * All validators bundled together
 */
export const validators = {
  cpf,
  cnpj,
  document: {
    validate: validateDocument,
    detect: detectDocumentType,
    format: formatDocument,
    unformat: unformatDocument,
  },
  ethereum: {
    validate: validateEthereumAddress,
    normalize: normalizeEthereumAddress,
  },
};

export default validators;
