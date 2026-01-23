import { describe, it, expect } from 'vitest';
import { cpf, cnpj, validateDocument, detectDocumentType, validateEthereumAddress } from './index';

describe('CPF Validator', () => {
  describe('validate', () => {
    it('should validate correct CPF', () => {
      expect(cpf.validate('52998224725')).toBe(true);
      expect(cpf.validate('529.982.247-25')).toBe(true);
    });

    it('should reject invalid CPF', () => {
      expect(cpf.validate('11111111111')).toBe(false);
      expect(cpf.validate('12345678901')).toBe(false);
      expect(cpf.validate('123')).toBe(false);
      expect(cpf.validate('')).toBe(false);
    });

    it('should reject all same digits', () => {
      expect(cpf.validate('00000000000')).toBe(false);
      expect(cpf.validate('99999999999')).toBe(false);
    });
  });

  describe('format', () => {
    it('should format CPF correctly', () => {
      expect(cpf.format('52998224725')).toBe('529.982.247-25');
    });

    it('should pad short numbers', () => {
      expect(cpf.format('1234567890')).toBe('012.345.678-90');
    });
  });

  describe('unformat', () => {
    it('should remove formatting', () => {
      expect(cpf.unformat('529.982.247-25')).toBe('52998224725');
    });
  });

  describe('generate', () => {
    it('should generate valid CPF', () => {
      const generated = cpf.generate();
      expect(generated).toHaveLength(11);
      expect(cpf.validate(generated)).toBe(true);
    });
  });
});

describe('CNPJ Validator', () => {
  describe('validate', () => {
    it('should validate correct CNPJ', () => {
      expect(cnpj.validate('11222333000181')).toBe(true);
      expect(cnpj.validate('11.222.333/0001-81')).toBe(true);
    });

    it('should reject invalid CNPJ', () => {
      expect(cnpj.validate('11111111111111')).toBe(false);
      expect(cnpj.validate('12345678901234')).toBe(false);
      expect(cnpj.validate('123')).toBe(false);
      expect(cnpj.validate('')).toBe(false);
    });
  });

  describe('format', () => {
    it('should format CNPJ correctly', () => {
      expect(cnpj.format('11222333000181')).toBe('11.222.333/0001-81');
    });
  });

  describe('unformat', () => {
    it('should remove formatting', () => {
      expect(cnpj.unformat('11.222.333/0001-81')).toBe('11222333000181');
    });
  });

  describe('generate', () => {
    it('should generate valid CNPJ', () => {
      const generated = cnpj.generate();
      expect(generated).toHaveLength(14);
      expect(cnpj.validate(generated)).toBe(true);
    });
  });
});

describe('Document Validation', () => {
  describe('validateDocument', () => {
    it('should validate CPF when legalEntity is PF', () => {
      expect(validateDocument('52998224725', 'PF')).toBe(true);
      expect(validateDocument('11222333000181', 'PF')).toBe(false);
    });

    it('should validate CNPJ when legalEntity is PJ', () => {
      expect(validateDocument('11222333000181', 'PJ')).toBe(true);
      expect(validateDocument('52998224725', 'PJ')).toBe(false);
    });

    it('should auto-detect based on length', () => {
      expect(validateDocument('52998224725')).toBe(true);
      expect(validateDocument('11222333000181')).toBe(true);
    });
  });

  describe('detectDocumentType', () => {
    it('should detect CPF', () => {
      expect(detectDocumentType('52998224725')).toBe('PF');
    });

    it('should detect CNPJ', () => {
      expect(detectDocumentType('11222333000181')).toBe('PJ');
    });

    it('should return null for invalid', () => {
      expect(detectDocumentType('12345')).toBeNull();
      expect(detectDocumentType('12345678901')).toBeNull(); // Invalid CPF
    });
  });
});

describe('Ethereum Address Validation', () => {
  it('should validate correct addresses', () => {
    expect(validateEthereumAddress('0x742d35Cc6634C0532925a3b844Bc9e7595f7aaEf')).toBe(true);
    expect(validateEthereumAddress('0x0000000000000000000000000000000000000000')).toBe(true);
  });

  it('should reject invalid addresses', () => {
    expect(validateEthereumAddress('742d35Cc6634C0532925a3b844Bc9e7595f7aaEf')).toBe(false);
    expect(validateEthereumAddress('0x742d35Cc6634C0532925a3b844Bc9e7595f7aa')).toBe(false);
    expect(validateEthereumAddress('not-an-address')).toBe(false);
    expect(validateEthereumAddress('')).toBe(false);
  });
});
