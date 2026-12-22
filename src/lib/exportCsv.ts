// Exportaciones CSV del lado admin. Dos formatos:
//  1) Designaciones: una persona por fila (como plazas.csv).
//  2) Tablero "base": una entidad por fila, mismas columnas que base.csv
//     (inverso de supabase/seed/generate_seed.py).
import type { MockReport, Estado, FormData, BloqueJData, BloqueIData } from '../types';
import { ORGANOS, type EstructuraSEA, type EstructuraEstado } from '../data/estructura';
import { scoreItems, calcularConsolidacion } from './scoring';
import { sanitizeBloqueJ } from './bloqueJVisibility';
import { emptyFormData } from '../data/mockReports';
import { FIELD_DESCRIPTIONS } from './fieldDictionary';
import { zipStore } from './zip';
import { SUBSECCIONES, textoDescarga, type TextosEstado } from './textosTablero';

// ── CSV helpers ────────────────────────────────────────────────────────────
function field(v: string | number | null | undefined): string {
  if (v === null || v === undefined || v === '') return '';
  const s = String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function toCsv(rows: (string | number | null | undefined)[][]): string {
  // BOM para que Excel reconozca UTF-8 (igual que base.csv, utf-8-sig).
  return '﻿' + rows.map(r => r.map(field).join(',')).join('\r\n') + '\r\n';
}

export function downloadBlob(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function downloadCsv(filename: string, content: string): void {
  downloadBlob(filename, new Blob([content], { type: 'text/csv;charset=utf-8;' }));
}

const EST_VACIA: EstructuraEstado = { cs: 0, cpc: 0, cc: 0, crsf: 0, st: 0 };
const boolLabel = (b: boolean | null): string => (b === true ? 'Sí' : b === false ? 'No' : '');

const SESION_LABEL: Record<string, string> = {
  no_aplica: 'No aplica',
  '1_a_6_meses': '1 a 6 meses',
  '6_meses_1_año': '6 meses a 1 año',
  mas_1_año: 'Más de 1 año',
};
const sesionLabel = (code: string): string => SESION_LABEL[code] ?? '';

// Orden alfabético por nombre = orden de filas de base.csv; ENTIDAD es la
// secuencia 1..N resultante.
function sortedReports(reports: MockReport[], byId: Map<string, Estado>): { report: MockReport; estado: Estado }[] {
  return reports
    .map(r => ({ report: r, estado: byId.get(r.estadoId) }))
    .filter((x): x is { report: MockReport; estado: Estado } => !!x.estado)
    .sort((a, b) => a.estado.nombre.localeCompare(b.estado.nombre, 'es'));
}

// ── 1) Designaciones (una persona por fila) ─────────────────────────────────
const DESIGNACIONES_HEADER = [
  'estado', 'organo', 'designacion', 'fecha inicio', 'fecha termino',
  'nombre', 'apellido paterno', 'apellido materno', 'cargo', 'institución', 'telefono', 'correo',
];

export function buildDesignacionesCsv(reports: MockReport[], estados: Estado[]): string {
  const byId = new Map(estados.map(e => [e.id, e]));
  const rows: (string | number)[][] = [DESIGNACIONES_HEADER];
  for (const { report, estado } of sortedReports(reports, byId)) {
    const des = report.formData.bloque_b.designaciones;
    for (const org of ORGANOS) {
      for (const seat of des[org.key] ?? []) {
        rows.push([
          estado.nombre, org.label,
          boolLabel(seat.vigente),
          seat.fecha_designacion, seat.fecha_termino,
          seat.nombre, seat.apellido_paterno, seat.apellido_materno,
          seat.cargo, seat.institucion, seat.telefono, seat.correo,
        ]);
      }
    }
  }
  return toCsv(rows);
}

// ── 2) Tablero base (una entidad por fila, formato base.csv) ────────────────
const BASE_HEADER = [
  'ENTIDAD', 'NOM_ENT',
  'DES_LEY_TIT', 'DES_LEY_CS', 'DES_LEY_CPC', 'DES_LEY_CC', 'DES_LEY_CRSF',
  'DES_PEND_TIT', 'DES_PEND_CS', 'DES_PEND_CPC', 'DES_PEND_CC', 'DES_PEND_CRSF',
  'DES_VIG_TIT', 'DES_VIG_CS', 'DES_VIG_CPC', 'DES_VIG_CC', 'DES_VIG_CRSF',
  'SES_ULT_CC', 'SES_ULT_CE', 'SES_ULT_CRSF', 'SES_ORD_2026_CC', 'SES_ORD_2026_CE', 'SES_ORD_2026_CRSF',
  'PRES_TOTAL_CPC_2026', 'PRES_TOTAL_SESEA_2023', 'PRES_TOTAL_SESEA_2024', 'PRES_TOTAL_SESEA_2025', 'PRES_TOTAL_SESEA_2026',
  'PRES_CAP_1000', 'PRES_CAP_2000', 'PRES_CAP_3000', 'PRES_CAP_4000', 'PRES_CAP_5000',
  'PRES_CAP_6000', 'PRES_CAP_7000', 'PRES_CAP_8000', 'PRES_CAP_9000',
  'ESTRU_PP', 'ESTRU_PDE', 'ESTRU_JA', 'ESTRU_OFT', 'ESTRU_OTRO',
  'CAP_PLAT', 'CAP_CURSOS', 'CAP_SERV_PUB',
  'NORM_CL', 'NORM_CPE', 'NORM_LFS', 'NORM_LEA', 'NORM_LOAPE', 'NORM_LOFGL', 'NORM_LOTJAE', 'NORM_LRAE', 'NORM_TEXT',
  'GRADO_CONS_PIPEA_APROB', 'GRADO_CONS_PIPEA_EJEC', 'GRADO_CONS_IMPL_MEC_SEG', 'GRADO_CONS_IMPL_LINK_MEC_SEG',
  'GRADO_CONS_IMPL_INFORMES_SEG', 'GRADO_CONS_IMPL_LINK_INFORMES_SEG', 'GRADO_CONS_IMPL_CC_INFORMES_SEG',
  'GRADO_CONS_PRESUP_INST', 'GRADO_CONS_PRESUP_METOD', 'GRADO_CONS_INDIC_CC', 'GRADO_CONS_INDIC_INFORMES',
  'GRADO_CONS_INDIC_FICHAS', 'GRADO_CONS_SE_METOD_CC', 'GRADO_CONS_EVAL_PEA', 'GRADO_CONS_EVAL_INFORMES', 'GRADO_CONS_EVAL_METOD',
  'GRADO_CONS_EVAL_ESTRATEG', 'GRADO_CONS_EVAL_RUTA',
  'GRADO_CONS_PIPEA_APROB_NUM', 'GRADO_CONS_PIPEA_EJEC_NUM', 'GRADO_CONS_IMPL_MEC_SEG_NUM', 'GRADO_CONS_IMPL_LINK_MEC_SEG_NUM',
  'GRADO_CONS_IMPL_INFORMES_SEG_NUM', 'GRADO_CONS_IMPL_LINK_INFORMES_SEG_NUM', 'GRADO_CONS_IMPL_CC_INFORMES_SEG_NUM',
  'GRADO_CONS_PRESUP_INST_NUM', 'GRADO_CONS_PRESUP_METOD_NUM', 'GRADO_CONS_INDIC_CC_NUM', 'GRADO_CONS_INDIC_INFORMES_NUM',
  'GRADO_CONS_INDIC_FICHAS_NUM', 'GRADO_CONS_SE_METOD_CC_NUM', 'GRADO_CONS_EVAL_PEA_NUM', 'GRADO_CONS_EVAL_INFORMES_NUM', 'GRADO_CONS_EVAL_METOD_NUM',
  'GRADO_CONS_EVAL_ESTRATEG_NUM', 'GRADO_CONS_EVAL_RUTA_NUM',
  'GRADO_CONS_TOTAL', 'GRADO_CONS_TEXT', 'GRADO_CONS_PORC',
  'GRADO_CONS_IMPLEM_TEXT', 'GRADO_CONS_IMPLEM_NUM', 'GRADO_CONS_INDIC_TEXT', 'GRADO_CONS_INIDC_NUM',
  'GRADO_CONS_SYE_TEXT', 'GRADO_CONS_SYE_NUM',
  'EXP_SUB_TEXT', 'NOTAS',
];

// Reactivos GRADO_CONS en el orden de columnas (Sí/No 55-72 y _NUM 73-90).
const SCORE_KEYS: (keyof ReturnType<typeof scoreItems>)[] = [
  'pipea_aprob', 'pipea_ejec', 'impl_mec_seg', 'impl_link_mec_seg', 'impl_informes_seg',
  'impl_link_informes_seg', 'impl_cc_informes_seg', 'presup_inst', 'presup_metod',
  'indic_cc', 'indic_informes', 'indic_fichas', 'se_metod_cc', 'eval_pea', 'eval_informes',
  'eval_metod', 'eval_estrateg', 'eval_ruta',
];

const LEYES: (keyof BloqueIData)[] = ['constitucion', 'cpe', 'lfs', 'lea', 'loape', 'lofgl', 'lotjae', 'lrae'];
function normText(i: BloqueIData): string {
  return LEYES.map(k => i[k].descripcion.trim()).filter(Boolean).join(' ');
}

function baseRow(report: MockReport, estado: Estado, est: EstructuraEstado, entidad: number): (string | number)[] {
  const fd = report.formData;
  const b = fd.bloque_b.designaciones;
  const e = fd.bloque_e, f = fd.bloque_f, g = fd.bloque_g, h = fd.bloque_h, i = fd.bloque_i;
  // Saneado: hijos condicionales huérfanos (padre en "No") no deben exportarse.
  const j: BloqueJData = sanitizeBloqueJ(fd.bloque_j);
  const vig = (k: keyof EstructuraEstado) => (b[k] ?? []).filter(s => s.vigente === true).length;
  const pend = (k: keyof EstructuraEstado) => (b[k] ?? []).filter(s => s.vigente === false).length;

  const items = scoreItems(j);
  const { puntaje, puntaje_impl, puntaje_indic, puntaje_sye } = calcularConsolidacion(j);
  const pct = (n: number) => `${n}%`;

  return [
    entidad, estado.nombre,
    est.st, est.cs, est.cpc, est.cc, est.crsf,
    pend('st'), pend('cs'), pend('cpc'), pend('cc'), pend('crsf'),
    vig('st'), vig('cs'), vig('cpc'), vig('cc'), vig('crsf'),
    sesionLabel(e.ult_sesion_cc), sesionLabel(e.ult_sesion_ce), sesionLabel(e.ult_sesion_crsf),
    e.sesiones_prog_cc_2026, e.sesiones_prog_ce_2026, e.sesiones_prog_crsf_2026,
    f.presupuesto_cpc_2026, f.presupuesto_2023, f.presupuesto_2024, f.presupuesto_2025, f.presupuesto_2026,
    f.cap_1000, f.cap_2000, f.cap_3000, f.cap_4000, f.cap_5000, f.cap_6000, f.cap_7000, f.cap_8000, f.cap_9000,
    g.plazas_politica_publica, g.plazas_plataforma_digital, g.plazas_juridico_admin, g.plazas_titular, g.plazas_otra,
    boolLabel(h.tiene_plataforma), h.num_cursos_vigentes, h.num_servidores_capacitados,
    boolLabel(i.constitucion.tuvo_cambios), boolLabel(i.cpe.tuvo_cambios), boolLabel(i.lfs.tuvo_cambios),
    boolLabel(i.lea.tuvo_cambios), boolLabel(i.loape.tuvo_cambios), boolLabel(i.lofgl.tuvo_cambios),
    boolLabel(i.lotjae.tuvo_cambios), boolLabel(i.lrae.tuvo_cambios), normText(i),
    // GRADO_CONS Sí/No (55-72)
    ...SCORE_KEYS.map(k => (items[k] > 0 ? 'Sí' : 'No')),
    // GRADO_CONS _NUM (73-90)
    ...SCORE_KEYS.map(k => items[k]),
    // Totales (91-99). TEXT/IMPLEM_TEXT/INDIC_TEXT son narrativas no capturadas → vacías.
    puntaje, '', pct(puntaje),
    '', pct(puntaje_impl), '', pct(puntaje_indic),
    j.eval_hallazgos, pct(puntaje_sye),
    fd.bloque_l.experiencias, fd.bloque_l.notas,
  ];
}

// ── 3) Columnas completas (todo form_data que no está ya en base) ───────────
// Las columnas curadas de BASE_HEADER son un resumen: dejan fuera muchos campos
// que el formulario captura y que sí viven en Supabase. Aquí se anexan esos
// campos, aplanados con clave-ruta (p. ej. "bloque_j.indic_num"), para que la
// descarga sea completa. Al recorrer bloques enteros, cualquier pregunta nueva
// del formulario aparece sola, sin tocar el exportador.

// Bloques que se vuelcan crudos. Se omiten bloque_a (ya está en ENTIDAD/NOM_ENT)
// y bloque_b (arreglos de longitud variable → cubiertos por designaciones).
const DUMP_BLOQUES = ['bloque_e', 'bloque_f', 'bloque_g', 'bloque_h', 'bloque_i', 'bloque_j', 'bloque_l'] as const;

// Campos que baseRow ya copia de forma literal a una columna curada: se excluyen
// del volcado para no duplicar. (Las columnas GRADO_CONS_* NO son copias
// literales sino puntajes derivados, así que los campos crudos de bloque_j que
// los alimentan sí se conservan.)
const EXCLUDE_PATHS = new Set<string>([
  'bloque_e.ult_sesion_cc', 'bloque_e.ult_sesion_ce', 'bloque_e.ult_sesion_crsf',
  'bloque_e.sesiones_prog_cc_2026', 'bloque_e.sesiones_prog_ce_2026', 'bloque_e.sesiones_prog_crsf_2026',
  'bloque_f.presupuesto_2023', 'bloque_f.presupuesto_2024', 'bloque_f.presupuesto_2025',
  'bloque_f.presupuesto_2026', 'bloque_f.presupuesto_cpc_2026',
  'bloque_f.cap_1000', 'bloque_f.cap_2000', 'bloque_f.cap_3000', 'bloque_f.cap_4000', 'bloque_f.cap_5000',
  'bloque_f.cap_6000', 'bloque_f.cap_7000', 'bloque_f.cap_8000', 'bloque_f.cap_9000',
  'bloque_g.plazas_politica_publica', 'bloque_g.plazas_plataforma_digital', 'bloque_g.plazas_juridico_admin',
  'bloque_g.plazas_titular', 'bloque_g.plazas_otra',
  'bloque_h.tiene_plataforma', 'bloque_h.num_cursos_vigentes', 'bloque_h.num_servidores_capacitados',
  'bloque_i.constitucion.tuvo_cambios', 'bloque_i.cpe.tuvo_cambios', 'bloque_i.lfs.tuvo_cambios',
  'bloque_i.lea.tuvo_cambios', 'bloque_i.loape.tuvo_cambios', 'bloque_i.lofgl.tuvo_cambios',
  'bloque_i.lotjae.tuvo_cambios', 'bloque_i.lrae.tuvo_cambios',
  'bloque_j.eval_hallazgos',
  'bloque_l.experiencias', 'bloque_l.notas',
]);

type Leaf = string | number | boolean | null | undefined | string[];

function fmtLeaf(v: Leaf): string {
  if (v === null || v === undefined || v === '') return '';
  if (typeof v === 'boolean') return v ? 'Sí' : 'No';
  if (Array.isArray(v)) return v.join('; ');
  return String(v);
}

// Aplana un objeto a pares [ruta, valor], recorriendo objetos anidados; los
// arreglos se tratan como hoja.
function flatten(obj: Record<string, unknown>, prefix: string, out: [string, string][]): void {
  for (const [k, v] of Object.entries(obj)) {
    const path = `${prefix}${k}`;
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      flatten(v as Record<string, unknown>, `${path}.`, out);
    } else {
      out.push([path, fmtLeaf(v as Leaf)]);
    }
  }
}

// Rutas de las columnas extra, en orden del esquema, sin las ya excluidas.
const EXTRA_COLS: string[] = (() => {
  const schema = emptyFormData('', '') as unknown as Record<string, Record<string, unknown>>;
  const out: [string, string][] = [];
  for (const b of DUMP_BLOQUES) flatten(schema[b], `${b}.`, out);
  return out.map(([p]) => p).filter(p => !EXCLUDE_PATHS.has(p));
})();

function extraValues(fd: FormData): string[] {
  const out: [string, string][] = [];
  // Saneo el Bloque J para que los hijos huérfanos salgan vacíos también en el
  // volcado crudo, igual que en baseRow.
  const obj = { ...fd, bloque_j: sanitizeBloqueJ(fd.bloque_j) } as unknown as Record<string, Record<string, unknown>>;
  for (const b of DUMP_BLOQUES) flatten(obj[b], `${b}.`, out);
  const map = new Map(out);
  return EXTRA_COLS.map(p => map.get(p) ?? '');
}

// Encabezados del CSV de datos: columnas curadas + columnas extra completas +
// textos del tablero de visualización.
export function datosColumns(): string[] {
  return [...BASE_HEADER, ...EXTRA_COLS, ...SUBSECCIONES.map(s => s.columna)];
}

export function buildBaseCsv(reports: MockReport[], estados: Estado[], estructura: EstructuraSEA, textos: Record<string, TextosEstado>): string {
  const byId = new Map(estados.map(e => [e.id, e]));
  const header = datosColumns();
  // Fila de índices numéricos como en base.csv (decorativa).
  const indexRow = header.map((_, idx) => (idx === 0 || idx === header.length - 1 ? '' : String(idx)));
  const rows: (string | number)[][] = [indexRow, header];
  sortedReports(reports, byId).forEach(({ report, estado }, n) => {
    rows.push([
      ...baseRow(report, estado, estructura[estado.id] ?? EST_VACIA, n + 1),
      ...extraValues(report.formData),
      ...SUBSECCIONES.map(s => textoDescarga(s.key, report.formData.bloque_j, textos[estado.id])),
    ]);
  });
  return toCsv(rows);
}

// ── Diccionario de datos: una fila por columna de datos.csv ─────────────────
export function buildDiccionarioCsv(): string {
  const rows: string[][] = [['Nombre_columna', 'Descripción']];
  for (const col of datosColumns()) rows.push([col, FIELD_DESCRIPTIONS[col] ?? '']);
  return toCsv(rows);
}

// Empaqueta datos + diccionario en un solo .zip para la descarga del tablero.
export function buildTableroZip(reports: MockReport[], estados: Estado[], estructura: EstructuraSEA, textos: Record<string, TextosEstado>): Blob {
  return zipStore([
    { name: 'datos.csv', content: buildBaseCsv(reports, estados, estructura, textos) },
    { name: 'diccionario.csv', content: buildDiccionarioCsv() },
  ]);
}
