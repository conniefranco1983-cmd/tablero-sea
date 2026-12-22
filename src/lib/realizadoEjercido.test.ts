import { describe, it, expect } from 'vitest';
import { deriveStatuses } from './completeness';
import { validarSumaCapitulos } from './validation';
import { MOCK_REPORTS } from '../data/mockReports';
import { ESTRUCTURA_SEA } from '../data/estructura';

// Reporte lleno de AGS: C y D completas de origen.
const base = MOCK_REPORTS.find(r => r.estadoId === 'AGS')!.formData;
const est = ESTRUCTURA_SEA['AGS'];

describe('sesiones programadas (bloqueadas) vs. realizadas', () => {
  it('las programadas vacías no impiden completar C', () => {
    const fd = { ...base, bloque_e: { ...base.bloque_e, sesiones_prog_cc_2026: '' as const, sesiones_prog_ce_2026: '' as const } };
    expect(deriveStatuses(fd, est).bloqueStatuses.C).toBe('completo');
  });

  it('las realizadas son obligatorias', () => {
    const fd = { ...base, bloque_e: { ...base.bloque_e, sesiones_real_ce_2026: '' as const } };
    expect(deriveStatuses(fd, est).bloqueStatuses.C).toBe('incompleto');
  });
});

describe('presupuesto asignado (bloqueado) vs. ejercido', () => {
  it('un asignado que no cuadra no bloquea D', () => {
    const fd = { ...base, bloque_f: { ...base.bloque_f, presupuesto_2026: 1 } };
    expect(validarSumaCapitulos(fd.bloque_f)).toEqual([]);
    expect(deriveStatuses(fd, est).bloqueStatuses.D).toBe('completo');
  });

  it('el desglose del ejercido debe sumar el ejercido', () => {
    const f = { ...base.bloque_f, ejercido_cap_1000: 0 };
    expect(validarSumaCapitulos(f)).toHaveLength(1);
    expect(deriveStatuses({ ...base, bloque_f: f }, est).bloqueStatuses.D).toBe('incompleto');
  });

  it('el ejercido es obligatorio', () => {
    const fd = { ...base, bloque_f: { ...base.bloque_f, ejercido_2026: '' as const } };
    expect(deriveStatuses(fd, est).bloqueStatuses.D).toBe('incompleto');
  });
});
