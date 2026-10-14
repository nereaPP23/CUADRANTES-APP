import { AbstractControl, ValidationErrors } from '@angular/forms';

const LETRAS = 'TRWAGMYFPDXBNJZSQVHLCKE';

export function limpiarDni(v: string): string {
  return (v || '').toUpperCase().replace(/[\s-]/g, '');
}

export function letraDni(valor: string): string | null {
  const base = limpiarDni(valor)
    .slice(0, 8)
    .replace('X', '0')
    .replace('Y', '1')
    .replace('Z', '2');
  return /^\d{8}$/.test(base) ? LETRAS[parseInt(base, 10) % 23] : null;
}

export function dniValidator(c: AbstractControl): ValidationErrors | null {
  const v = limpiarDni(c.value);
  if (!v) return null;
  if (!/^[XYZ\d]\d{7}[A-Z]$/.test(v)) return { dniFormato: true };
  return letraDni(v) === v[8] ? null : { dniLetra: true };
}
