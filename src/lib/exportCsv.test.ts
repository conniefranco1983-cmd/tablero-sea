import { describe, it, expect } from 'vitest';
import { datosColumns, buildBaseCsv, buildDiccionarioCsv } from './exportCsv';
import { FIELD_DESCRIPTIONS } from './fieldDictionary';
import { zipStore, _crc32 } from './zip';
import { MOCK_REPORTS } from '../data/mockReports';
import { ESTADOS } from '../data/estados';
import { ESTRUCTURA_SEA } from '../data/estructura';

const cols = datosColumns();

describe('columnas de datos completas', () => {
  it('anexa campos crudos que base.csv no cubría', () => {
    expect(cols).toContain('bloque_h.temas_cursos');
    expect(cols).toContain('bloque_j.indic_num');
    expect(cols).toContain('bloque_e.integrantes_suficientes');
    expect(cols).toContain('bloque_i.constitucion.descripcion');
  });

  it('no duplica columnas ya presentes en base.csv', () => {
    // presupuestos, plazas y hallazgos ya salen como columnas curadas.
    expect(cols).not.toContain('bloque_f.presupuesto_2023');
    expect(cols).not.toContain('bloque_g.plazas_titular');
    expect(cols).not.toContain('bloque_j.eval_hallazgos');
    expect(cols).not.toContain('bloque_l.notas');
    // sin nombres repetidos
    expect(new Set(cols).size).toBe(cols.length);
  });

  it('vuelca el valor capturado de un reporte lleno', () => {
    const full = MOCK_REPORTS.find(r => r.formData.bloque_h.temas_cursos !== '')!;
    const csv = buildBaseCsv([full], ESTADOS, ESTRUCTURA_SEA, {});
    expect(csv).toContain(full.formData.bloque_h.temas_cursos);
    expect(csv).toContain(String(full.formData.bloque_j.indic_num));
  });
});

describe('diccionario de datos', () => {
  it('cada columna de datos.csv tiene descripción', () => {
    const faltantes = cols.filter(c => !FIELD_DESCRIPTIONS[c]);
    expect(faltantes).toEqual([]);
  });

  it('genera una fila por columna más el encabezado', () => {
    const lines = buildDiccionarioCsv().trimEnd().split('\r\n');
    expect(lines.length).toBe(cols.length + 1);
  });
});

describe('zipStore', () => {
  it('CRC-32 coincide con el vector estándar', () => {
    expect(_crc32(new TextEncoder().encode('123456789')).toString(16)).toBe('cbf43926');
  });

  it('produce un contenedor zip válido (firma PK)', async () => {
    const blob = zipStore([{ name: 'a.csv', content: 'x' }]);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    expect(bytes[0]).toBe(0x50); // P
    expect(bytes[1]).toBe(0x4b); // K
  });
});
