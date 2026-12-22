import { describe, it, expect } from 'vitest';
import { plantilla, textoDescarga, SIN_INFORMACION, SUBSECCIONES } from './textosTablero';
import { buildBaseCsv, datosColumns } from './exportCsv';
import { emptyFormData, MOCK_REPORTS } from '../data/mockReports';
import { ESTADOS } from '../data/estados';
import { ESTRUCTURA_SEA } from '../data/estructura';

const vacio = emptyFormData('', '').bloque_j;
const ags = MOCK_REPORTS.find(r => r.estadoId === 'AGS')!;
const lleno = ags.formData.bloque_j;

describe('plantilla', () => {
  it('llena cada subsección con lo capturado', () => {
    expect(plantilla('h1', lleno)).toBe('Contempla 25 estrategias y 48 líneas de acción. Participan 71 instancias públicas. Cuenta con 145 indicadores aprobados por el CC-SEA, establecidos en Metodologías de Seguimiento y Evaluación y asociados a ejes (10), objetivos específicos (10), prioridades (125) y estrategias (25).');
    expect(plantilla('h2', lleno)).toBe('El seguimiento se lleva a cabo a través de https://sesea.gob.mx/seguimiento, con recopilación anual. A la fecha, se ha presentado 1 informe al CC-SEA.');
    expect(plantilla('h4', lleno)).toMatch(/^Cuenta con 145 indicadores aprobados por el CC-SEA/);
    expect(plantilla('h5', lleno)).toBe('No se han llevado a cabo evaluaciones a la PEA ni a su implementación.');
  });

  it('H.5 con evaluación usa liga, estrategias y ruta', () => {
    const j = { ...lleno, eval_pea: true, eval_informes: true, eval_link_infor: 'https://a.mx/i', eval_estrateg: 'Se ajustó el PTA.', eval_ruta: 'Actualizar metas' };
    expect(plantilla('h5', j)).toBe('Los resultados se documentan en https://a.mx/i. Estrategias derivadas de la evaluación: Se ajustó el PTA. Ruta a seguir derivada de la evaluación: Actualizar metas.');
  });

  it('omite la frase cuyo dato falta', () => {
    expect(plantilla('h1', { ...vacio, pipea_aprobado: true, pipea_num_lineas: 53 })).toBe('Contempla 53 líneas de acción.');
  });

  it('sin información no redacta nada, ni con los marcadores de la carga inicial', () => {
    for (const { key } of SUBSECCIONES) expect(plantilla(key, vacio)).toBe('');
    expect(plantilla('h2', { ...vacio, pipea_aprobado: true, impl_mec_seg: true, impl_link_mec_seg: 'Reportado (base 2026-Q1)' })).toBe('');
  });
});

describe('texto en la descarga', () => {
  it('guardado > plantilla > leyenda, y un texto borrado sale vacío', () => {
    const guardados = { h1: 'Propio', h2: '', h4: null, h5: null };
    expect(textoDescarga('h1', lleno, guardados)).toBe('Propio');
    expect(textoDescarga('h2', lleno, guardados)).toBe('');
    expect(textoDescarga('h4', lleno, guardados)).toBe(plantilla('h4', lleno));
    expect(textoDescarga('h4', vacio, guardados)).toBe(SIN_INFORMACION);
  });

  it('sale en datos.csv al final', () => {
    expect(datosColumns().slice(-4)).toEqual(['TEXTO_H1', 'TEXTO_H2', 'TEXTO_H4', 'TEXTO_H5']);
    const csv = buildBaseCsv([ags], ESTADOS, ESTRUCTURA_SEA, { AGS: { h1: 'a', h2: 'b', h4: 'c', h5: 'd' } });
    expect(csv.trimEnd().endsWith(',a,b,c,d')).toBe(true);
  });
});
