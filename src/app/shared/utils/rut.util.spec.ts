import { formatRut, isValidRut, normalizeRutForApi, stripRut } from './rut.util';

describe('rut.util', () => {
  describe('formatRut', () => {
    it('formatea 123456789 como 12.345.678-9', () => {
      expect(formatRut('123456789')).toBe('12.345.678-9');
    });

    it('formatea rut de 8 dígitos con K', () => {
      expect(formatRut('1234567k')).toBe('1.234.567-K');
    });

    it('re-formatea un rut ya con puntos y guión', () => {
      expect(formatRut('12.345.678-9')).toBe('12.345.678-9');
    });

    it('devuelve el valor original cuando es muy corto', () => {
      expect(formatRut('1')).toBe('1');
      expect(formatRut('')).toBe('');
    });
  });

  describe('normalizeRutForApi', () => {
    it('quita puntos y deja guión', () => {
      expect(normalizeRutForApi('12.345.678-9')).toBe('12345678-9');
    });

    it('agrega guión si no lo tiene', () => {
      expect(normalizeRutForApi('123456789')).toBe('12345678-9');
    });
  });

  describe('stripRut', () => {
    it('deja solo dígitos y K en mayúscula', () => {
      expect(stripRut('12.345.678-k')).toBe('12345678K');
    });
  });

  describe('isValidRut', () => {
    it('acepta un rut válido', () => {
      expect(isValidRut('11.111.111-1')).toBeTrue();
    });

    it('rechaza dígito verificador incorrecto', () => {
      expect(isValidRut('11.111.111-2')).toBeFalse();
    });

    it('rechaza valores sin formato de rut', () => {
      expect(isValidRut('abc')).toBeFalse();
      expect(isValidRut('')).toBeFalse();
    });
  });
});
