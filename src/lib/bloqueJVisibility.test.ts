import { describe, it, expect } from 'vitest';
import { sanitizeBloqueJ } from './bloqueJVisibility';
import { scoreItems } from './scoring';
import { deriveStatuses } from './completeness';
import { buildBaseCsv } from './exportCsv';
import { SECCIONES } from '../components/blocks/BloqueK';
import { emptyFormData } from '../data/mockReports';
import { ESTADOS } from '../data/estados';
import { ESTRUCTURA_SEA } from '../data/estructura';
import type { BloqueJData, FormData, MockReport } from '../types';

const EST_VACIA = { cs: 0, cpc: 0, cc: 0, crsf: 0, st: 0 };
const MARK = 'Reportado (base 2026-Q1)';

function form(patch: Partial<BloqueJData>): FormData {
  const fd = emptyFormData(ESTADOS[0].id, 'Titular');
  Object.assign(fd.bloque_j, patch);
  return fd;
}

function reportFrom(fd: FormData): MockReport {
  return {
    estadoId: ESTADOS[0].id, periodoId: '2026-Q1', status: 'borrador', progreso: 0,
    bloqueStatuses: {} as MockReport['bloqueStatuses'], formData: fd,
    ultimo_guardado: null, fecha_envio: null, updated_at: '', comentarios_admin: '',
  };
}

describe('sanitizeBloqueJ', () => {
  it('vacía el hijo cuando el padre está en "No"', () => {
    const s = sanitizeBloqueJ(form({
      impl_informes_seg: false, impl_link_informes_seg: MARK, impl_cc_informes_seg: true,
    }).bloque_j);
    expect(s.impl_link_informes_seg).toBe('');
    expect(s.impl_cc_informes_seg).toBeNull();
  });

  it('conserva el hijo cuando el padre está en "Sí"', () => {
    const s = sanitizeBloqueJ(form({
      impl_informes_seg: true, impl_link_informes_seg: MARK, impl_cc_informes_seg: true,
    }).bloque_j);
    expect(s.impl_link_informes_seg).toBe(MARK);
    expect(s.impl_cc_informes_seg).toBe(true);
  });

  it('anula toda la §2 cuando no hay PI-PEA aprobado', () => {
    const s = sanitizeBloqueJ(form({
      pipea_aprobado: false, pipea_no_motivos: 'x',
      impl_mec_seg: true, impl_link_mec_seg: MARK,
    }).bloque_j);
    expect(s.impl_mec_seg).toBeNull();
    expect(s.impl_link_mec_seg).toBe('');
  });

  it('no altera un reporte válido (todos los padres coherentes)', () => {
    const j = form({
      pipea_aprobado: true, pipea_fecha_aprob: '2025-01-01', pipea_ejec: 'en_ejecucion',
      eval_pea: true, eval_informes: true, eval_estrateg: 'real', eval_ruta: 'real',
    }).bloque_j;
    expect(sanitizeBloqueJ(j)).toEqual(j);
  });
});

describe('scoreItems ignora hijos huérfanos', () => {
  it('no puntúa ligas/textos si el padre está en "No"', () => {
    const s = scoreItems(form({
      eval_pea: false, eval_informes: true, eval_metod: MARK, eval_estrateg: MARK, eval_ruta: MARK,
      impl_mec_seg: false, impl_link_mec_seg: MARK,
    }).bloque_j);
    expect(s.eval_metod).toBe(0);
    expect(s.eval_estrateg).toBe(0);
    expect(s.eval_ruta).toBe(0);
    expect(s.eval_informes).toBe(0);
    expect(s.impl_link_mec_seg).toBe(0);
  });

  it('no puntúa estrategias/ruta si no hay informe de la evaluación', () => {
    const s = scoreItems(form({
      eval_pea: true, eval_informes: false, eval_estrateg: MARK, eval_ruta: MARK,
    }).bloque_j);
    expect(s.eval_estrateg).toBe(0);
    expect(s.eval_ruta).toBe(0);
  });

  it('sí puntúa cuando el padre está en "Sí"', () => {
    const s = scoreItems(form({
      eval_pea: true, eval_informes: true, eval_estrateg: MARK, eval_ruta: MARK,
    }).bloque_j);
    expect(s.eval_estrateg).toBe(5);
    expect(s.eval_ruta).toBe(5);
  });
});

describe('buildBaseCsv no filtra valores huérfanos', () => {
  it('omite el hijo cuando el padre está en "No"', () => {
    const csv = buildBaseCsv([reportFrom(form({
      eval_pea: false, eval_estrateg: MARK, eval_ruta: MARK, eval_hallazgos: MARK,
    }))], ESTADOS, ESTRUCTURA_SEA, {});
    expect(csv).not.toContain(MARK);
  });

  it('conserva el hijo cuando el padre está en "Sí"', () => {
    const csv = buildBaseCsv([reportFrom(form({
      eval_pea: true, eval_informes: true, eval_estrateg: MARK,
    }))], ESTADOS, ESTRUCTURA_SEA, {});
    expect(csv).toContain(MARK);
  });
});

// Guardrail: sanitizeBloqueJ y reqH (completeness) deben coincidir en qué
// campos consideran activos. Si el saneo vaciara un campo que reqH aún exige,
// el progreso cambiaría; esta invariancia lo detecta y obliga a mantener ambos
// mapas sincronizados cuando se agregue una pregunta nueva.
describe('sanitizeBloqueJ concuerda con reqH', () => {
  const fixtures: FormData[] = [
    form({ pipea_aprobado: false, pipea_no_motivos: 'x', pipea_no_fecha_estim: false }),
    form({ pipea_aprobado: true, pipea_fecha_aprob: '2025-01-01', pipea_ejec: 'no_iniciado', pipea_fecha_prog: '2026-01-01' }),
    form({ impl_informes_seg: false, impl_link_informes_seg: MARK }),
    form({ presup_inst: false, presup_metod: true, presup_metod_link: MARK }),
    form({ indic_cc: false, indic_fichas: false, indic_informes: false }),
    form({ eval_pea: false, eval_estrateg: MARK, eval_informes: true, eval_metod: MARK }),
    form({ eval_pea: true, eval_informes: false, eval_estrateg: MARK, eval_ruta: MARK }),
  ];

  it('el saneo no cambia el progreso ni el estatus del bloque H', () => {
    for (const fd of fixtures) {
      const before = deriveStatuses(fd, EST_VACIA);
      const after = deriveStatuses({ ...fd, bloque_j: sanitizeBloqueJ(fd.bloque_j) }, EST_VACIA);
      expect(after.progreso).toBe(before.progreso);
      expect(after.bloqueStatuses.H).toBe(before.bloqueStatuses.H);
    }
  });
});

// El desglose visual de BloqueK debe cubrir exactamente los reactivos de
// scoreItems (ni de más ni de menos), para que la suma del desglose coincida
// siempre con el puntaje total.
describe('el desglose de BloqueK concuerda con scoreItems', () => {
  it('cubre cada reactivo una sola vez', () => {
    const keys = Object.keys(scoreItems(emptyFormData('', '').bloque_j));
    const usados = SECCIONES.flatMap(s => s.criterios.map(c => c.item));
    expect([...usados].sort()).toEqual(keys.sort());
    expect(new Set(usados).size).toBe(usados.length);
  });
});
