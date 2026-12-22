// Textos del tablero de visualización: uno por subsección del Bloque H, solo
// para el administrador. Mientras el administrador no guarde un texto propio se
// muestra la plantilla, llenada con lo capturado por el enlace.
import type { BloqueJData } from '../types';
import { sanitizeBloqueJ } from './bloqueJVisibility';

export type Subseccion = 'h1' | 'h2' | 'h4' | 'h5';

// null = sin texto guardado (se usa la plantilla); '' = el administrador lo borró.
export type TextosEstado = Record<Subseccion, string | null>;

export const SUBSECCIONES: { key: Subseccion; titulo: string; columna: string }[] = [
  { key: 'h1', titulo: 'H.1 PI-PEA', columna: 'TEXTO_H1' },
  { key: 'h2', titulo: 'H.2 Seguimiento a la implementación', columna: 'TEXTO_H2' },
  { key: 'h4', titulo: 'H.4 Indicadores', columna: 'TEXTO_H4' },
  { key: 'h5', titulo: 'H.5 Evaluación', columna: 'TEXTO_H5' },
];

export const SIN_INFORMACION = 'No se ha cargado información.';
const SIN_PIPEA = 'No cuenta con PI-PEA aprobado por el CC-SEA.';

// La carga inicial 2026-Q1 dejó "Reportado (base 2026-Q1)" donde no había dato.
const limpio = (s: string) => (s.startsWith('Reportado (base') ? '' : s.trim().replace(/\.+$/, ''));
const cuenta = (n: number, singular: string, plural: string) => `${n} ${n === 1 ? singular : plural}`;
const lista = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}` : xs.join(''));

function fraseIndicadores(j: BloqueJData): string {
  if (j.indic_cc === false || j.indic_num === 0) return 'No cuenta con indicadores aprobados por el CC-SEA.';
  if (j.indic_num === '') return '';
  const instrumento = limpio(j.indic_instr_vinc);
  const elementos = ([
    ['ejes', j.indic_ejes], ['objetivos específicos', j.indic_obj_esp], ['prioridades', j.indic_prior],
    ['estrategias', j.indic_estr], ['líneas de acción', j.indic_lin_acc],
  ] as const).filter(([, n]) => Number(n) > 0).map(([nombre, n]) => `${nombre} (${n})`);
  const detalle = lista([
    ...(instrumento ? [`establecidos en ${instrumento}`] : []),
    ...(elementos.length ? [`asociados a ${lista(elementos)}`] : []),
  ]);
  return `Cuenta con ${cuenta(j.indic_num, 'indicador aprobado', 'indicadores aprobados')} por el CC-SEA${detalle ? `, ${detalle}` : ''}.`;
}

function frasesH1(j: BloqueJData): string[] {
  if (j.pipea_aprobado === false) return [SIN_PIPEA];
  const contempla = lista([
    ...(j.pipea_num_estrategias !== '' ? [cuenta(j.pipea_num_estrategias, 'estrategia', 'estrategias')] : []),
    ...(j.pipea_num_lineas !== '' ? [cuenta(j.pipea_num_lineas, 'línea de acción', 'líneas de acción')] : []),
  ]);
  const frases = [
    contempla && `Contempla ${contempla}.`,
    j.pipea_num_inst === '' ? '' : `${j.pipea_num_inst === 1 ? 'Participa' : 'Participan'} ${cuenta(j.pipea_num_inst, 'instancia pública', 'instancias públicas')}.`,
  ].filter(Boolean);
  // Los indicadores solo complementan: por sí solos no son información de H.1.
  return frases.length ? [...frases, fraseIndicadores(j)] : [];
}

function frasesH2(j: BloqueJData): string[] {
  if (j.pipea_aprobado === false) return [SIN_PIPEA];
  const liga = limpio(j.impl_link_mec_seg);
  const frec = limpio(j.impl_frec_recop);
  const recopilacion = frec && `, con recopilación ${frec.charAt(0).toLowerCase()}${frec.slice(1)}`;
  const n = j.impl_num_informes_publ;
  return [
    j.impl_mec_seg === false ? 'No cuenta con un mecanismo de seguimiento.'
      : liga ? `El seguimiento se lleva a cabo a través de ${liga}${recopilacion}.`
      : recopilacion && `Cuenta con un mecanismo de seguimiento${recopilacion}.`,
    j.impl_informes_seg === false ? 'A la fecha, no se han emitido informes sobre la implementación.'
      : j.impl_cc_informes_seg === false || n === 0 ? 'A la fecha, no se han presentado informes al CC-SEA.'
      : n !== '' ? `A la fecha, ${n === 1 ? 'se ha presentado' : 'se han presentado'} ${cuenta(n, 'informe', 'informes')} al CC-SEA.`
      : '',
  ];
}

function frasesH5(j: BloqueJData): string[] {
  if (j.eval_pea === false) return ['No se han llevado a cabo evaluaciones a la PEA ni a su implementación.'];
  if (j.eval_informes === false) return ['No cuenta con un informe de la evaluación.'];
  const [liga, estrategias, ruta] = [j.eval_link_infor, j.eval_estrateg, j.eval_ruta].map(limpio);
  return [
    liga && `Los resultados se documentan en ${liga}.`,
    estrategias && `Estrategias derivadas de la evaluación: ${estrategias}.`,
    ruta && `Ruta a seguir derivada de la evaluación: ${ruta}.`,
  ];
}

// Redacción más repetida de cada columna de dashboard_sesea_bdd_21122026.xlsx.
// Se omite la frase cuyo dato falte; '' si no hay información en la subsección.
export function plantilla(sub: Subseccion, bloqueJ: BloqueJData): string {
  const j = sanitizeBloqueJ(bloqueJ);
  const frases = {
    h1: frasesH1,
    h2: frasesH2,
    h4: (x: BloqueJData) => [fraseIndicadores(x)],
    h5: frasesH5,
  }[sub](j);
  return frases.filter(Boolean).join(' ');
}

// Texto que sale en la descarga.
export function textoDescarga(sub: Subseccion, bloqueJ: BloqueJData, guardados?: TextosEstado): string {
  return guardados?.[sub] ?? (plantilla(sub, bloqueJ) || SIN_INFORMACION);
}
