/**
 * Utilidades de RUT chileno, port de formateaRut()/ValidarRut() del bundle legacy.
 */

/** Deja solo dígitos y K (sin puntos ni guión), en mayúscula. */
export function stripRut(value: string): string {
  return (value ?? '').replace(/\./g, '').replace(/-/g, '').trim().toUpperCase();
}

/** Formatea a `12.345.678-9`. Devuelve el valor tal cual si es muy corto. */
export function formatRut(value: string): string {
  const actual = stripRut(value).replace(/^0+/, '');
  if (actual === '' || actual.length <= 1) return value ?? '';
  const inicio = actual.substring(0, actual.length - 1);
  const dv = actual.substring(actual.length - 1);
  let conPuntos = '';
  let j = 1;
  for (let i = inicio.length - 1; i >= 0; i--) {
    conPuntos = inicio.charAt(i) + conPuntos;
    if (j % 3 === 0 && j <= inicio.length - 1) {
      conPuntos = '.' + conPuntos;
    }
    j++;
  }
  return `${conPuntos}-${dv}`;
}

/** Normaliza al formato que espera la API: `12345678-9` (sin puntos, con guión). */
export function normalizeRutForApi(value: string): string {
  const limpio = stripRut(value);
  if (limpio.length < 2) return limpio;
  return `${limpio.substring(0, limpio.length - 1)}-${limpio.substring(limpio.length - 1)}`;
}

/** Valida dígito verificador. Acepta con o sin puntos/guión. */
export function isValidRut(value: string): boolean {
  const limpio = stripRut(value);
  if (!/^\d{7,8}[0-9K]$/.test(limpio)) return false;
  const cuerpo = limpio.substring(0, limpio.length - 1);
  const dv = limpio.substring(limpio.length - 1).toLowerCase();
  let t = parseInt(cuerpo, 10);
  let m = 0;
  let s = 1;
  for (; t; t = Math.floor(t / 10)) {
    s = (s + (t % 10) * (9 - (m++ % 6))) % 11;
  }
  const dvCalc = s ? String(s - 1) : 'k';
  return dv === dvCalc;
}
