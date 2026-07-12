import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export function rutValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = (control.value ?? '').toString().replace(/\./g, '').replace(/-/g, '').toUpperCase();
    if (!value) return null;
    if (value.length < 8) return { rut: true };
    const body = value.slice(0, -1);
    const dv = value.slice(-1);
    let sum = 0;
    let mul = 2;
    for (let i = body.length - 1; i >= 0; i--) {
      sum += parseInt(body[i], 10) * mul;
      mul = mul === 7 ? 2 : mul + 1;
    }
    const expected = 11 - (sum % 11);
    const dvCalc = expected === 11 ? '0' : expected === 10 ? 'K' : String(expected);
    return dv === dvCalc ? null : { rut: true };
  };
}

export function chilePhoneValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const v = (control.value ?? '').toString().replace(/\s/g, '');
    if (!v) return null;
    return /^(\+?56)?9\d{8}$/.test(v) || /^(\+?56)?2\d{8}$/.test(v) ? null : { phone: true };
  };
}

export function emailValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const v = (control.value ?? '').toString();
    if (!v) return null;
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? null : { email: true };
  };
}
