import type { BloqueFData } from '../types';

export interface ValidationError {
  field: string;
  message: string;
}

// El desglose del presupuesto ejercido 2026 por capítulo debe sumar el total
// ejercido. (El asignado ya no se captura: se muestra bloqueado al enlace.)
export function validarSumaCapitulos(f: BloqueFData): ValidationError[] {
  if (f.ejercido_2026 === '') return [];
  const caps: (number | '')[] = [f.ejercido_cap_1000, f.ejercido_cap_2000, f.ejercido_cap_3000, f.ejercido_cap_4000, f.ejercido_cap_5000, f.ejercido_cap_6000, f.ejercido_cap_7000, f.ejercido_cap_8000, f.ejercido_cap_9000];
  const suma: number = caps.reduce((acc: number, c) => acc + (c === '' ? 0 : (c as number)), 0);
  const total: number = f.ejercido_2026 as number;
  if (Math.abs(suma - total) > 1) {
    return [{
      field: 'bloque_f.capitulos',
      message: `La suma de los capítulos ($${suma.toLocaleString('es-MX')}) no coincide con el presupuesto ejercido 2026 ($${total.toLocaleString('es-MX')}). Diferencia: $${(Math.abs(suma - total)).toLocaleString('es-MX')}.`,
    }];
  }
  return [];
}

export function formatMXN(value: number | ''): string {
  if (value === '') return '';
  return Number(value).toLocaleString('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: 0, maximumFractionDigits: 2 });
}
