import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import type { BloqueJData } from '../../types';
import { calcularConsolidacion, scoreItems } from '../../lib/scoring';
import { sanitizeBloqueJ } from '../../lib/bloqueJVisibility';

interface Props {
  bloqueJ: BloqueJData;
}

// El desglose deriva del mismo scoreItems que el total (única fuente): `item`
// es el reactivo puntuado; `campo` es el dato del formulario que respalda el
// indicador "no contestó". Así el desglose no puede divergir del puntaje.
type ScoreKey = keyof ReturnType<typeof scoreItems>;
type Criterio = { label: string; item: ScoreKey; campo: keyof BloqueJData };

const NIVEL_CONFIG = {
  Alto:  { classes: 'bg-guinda-800 border-guinda-700 text-white',       icon: TrendingUp,   bar: 'bg-guinda-200' },
  Medio: { classes: 'bg-guinda-100 border-guinda-200 text-guinda-900',  icon: Minus,        bar: 'bg-guinda-500' },
  Bajo:  { classes: 'bg-guinda-50 border-guinda-100 text-guinda-700',   icon: TrendingDown, bar: 'bg-guinda-300' },
};

export const SECCIONES: { key: 'impl' | 'indic' | 'sye'; label: string; max: number; criterios: Criterio[] }[] = [
  {
    key: 'impl',
    label: 'Implementación (PI-PEA, seguimiento y presupuesto)',
    max: 67.5,
    criterios: [
      { label: 'PI-PEA aprobado por el Comité Coordinador',                    item: 'pipea_aprob',            campo: 'pipea_aprobado' },
      { label: 'PI-PEA en ejecución',                                           item: 'pipea_ejec',             campo: 'pipea_ejec' },
      { label: 'Mecanismo de seguimiento a la implementación',                  item: 'impl_mec_seg',           campo: 'impl_mec_seg' },
      { label: 'Liga de la herramienta de seguimiento',                         item: 'impl_link_mec_seg',      campo: 'impl_link_mec_seg' },
      { label: 'Informes de seguimiento a la implementación',                   item: 'impl_informes_seg',      campo: 'impl_informes_seg' },
      { label: 'Liga de los informes de seguimiento',                           item: 'impl_link_informes_seg', campo: 'impl_link_informes_seg' },
      { label: 'Informes presentados al Comité Coordinador',                    item: 'impl_cc_informes_seg',   campo: 'impl_cc_informes_seg' },
      { label: 'Instrumento presupuestario o herramienta programática',         item: 'presup_inst',            campo: 'presup_inst' },
      { label: 'Metodología para etiquetar el recurso anticorrupción',          item: 'presup_metod',           campo: 'presup_metod' },
    ],
  },
  {
    key: 'indic',
    label: 'Indicadores',
    max: 7.5,
    criterios: [
      { label: 'Indicadores aprobados por el Comité Coordinador',               item: 'indic_cc',       campo: 'indic_cc' },
      { label: 'Informes sobre el resultado de los indicadores',                item: 'indic_informes', campo: 'indic_informes' },
      { label: 'Fichas de diseño de los indicadores',                           item: 'indic_fichas',   campo: 'indic_fichas' },
    ],
  },
  {
    key: 'sye',
    label: 'Seguimiento y evaluación de la PEA',
    max: 25,
    criterios: [
      { label: 'Metodologías de seguimiento y evaluación aprobadas por el CC', item: 'se_metod_cc',    campo: 'se_metod_cc' },
      { label: 'Evaluaciones realizadas a la PEA o a su implementación',        item: 'eval_pea',       campo: 'eval_pea' },
      { label: 'Informe de la evaluación disponible',                           item: 'eval_informes',  campo: 'eval_informes' },
      { label: 'Liga de la metodología de evaluación',                          item: 'eval_metod',     campo: 'eval_metod' },
      { label: 'Estrategias implementadas a partir de la evaluación',           item: 'eval_estrateg',  campo: 'eval_estrateg' },
      { label: 'Ruta definida a partir de los resultados de la evaluación',     item: 'eval_ruta',      campo: 'eval_ruta' },
    ],
  },
];

function SubSeccionBar({ label, score, max }: { label: string; score: number; max: number }) {
  const pct = max > 0 ? (score / max) * 100 : 0;
  return (
    <div>
      <div className="flex justify-between items-baseline mb-1">
        <p className="text-xs text-gray-600 font-medium">{label}</p>
        <span className="text-xs text-gray-500">{score} / {max} pts</span>
      </div>
      <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
        <div className="h-full bg-guinda-700 rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function BloqueK({ bloqueJ }: Props) {
  const { puntaje, puntaje_impl, puntaje_indic, puntaje_sye, nivel } = calcularConsolidacion(bloqueJ);
  // Misma fuente que el total; `j` saneado respalda el estado "no contestó".
  const items = scoreItems(bloqueJ);
  const j = sanitizeBloqueJ(bloqueJ);
  const cfg = NIVEL_CONFIG[nivel];
  const Icon = cfg.icon;

  return (
    <div className="space-y-6">
      <div className="rounded-lg bg-blue-50 border border-blue-100 px-4 py-3">
        <p className="text-xs text-blue-700">
          Este bloque se calcula automáticamente a partir de las respuestas del <strong>Bloque H</strong>. No requiere captura manual.
        </p>
      </div>

      {/* Resultado principal */}
      <div className={`card p-6 border ${cfg.classes}`}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider mb-1 opacity-70">Nivel de consolidación</p>
            <div className="flex items-center gap-3">
              <Icon size={28} />
              <span className="text-3xl font-bold">{nivel}</span>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs font-semibold uppercase tracking-wider mb-1 opacity-70">Puntaje total</p>
            <span className="text-5xl font-bold">{puntaje}</span>
            <span className="text-lg font-medium opacity-60"> / 100</span>
          </div>
        </div>
        <div className="mt-4">
          <div className="h-3 bg-black/10 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${cfg.bar}`}
              style={{ width: `${puntaje}%` }}
            />
          </div>
        </div>
      </div>

      {/* Desglose por subsección */}
      <div className="card p-5 space-y-3">
        <p className="text-sm font-semibold text-gray-700 mb-2">Puntaje por sección</p>
        <SubSeccionBar label="Implementación (PI-PEA, seguimiento y presupuesto)" score={puntaje_impl} max={67.5} />
        <SubSeccionBar label="Indicadores" score={puntaje_indic} max={7.5} />
        <SubSeccionBar label="Seguimiento y evaluación de la PEA" score={puntaje_sye} max={25} />
      </div>

      {/* Desglose por criterio */}
      {SECCIONES.map(sec => {
        const secScore = sec.key === 'impl' ? puntaje_impl : sec.key === 'indic' ? puntaje_indic : puntaje_sye;
        return (
          <div key={sec.key} className="card">
            <div className="px-5 py-3 bg-gray-50 border-b border-gray-100 flex justify-between items-center">
              <p className="text-sm font-semibold text-gray-700">{sec.label}</p>
              <span className="text-sm font-bold text-gray-600">{secScore} / {sec.max}</span>
            </div>
            <div className="divide-y divide-gray-100">
              {sec.criterios.map(c => {
                const earned = items[c.item];
                const cumple = earned > 0;
                const noContesta = j[c.campo] === null || j[c.campo] === undefined ||
                  (typeof j[c.campo] === 'string' && j[c.campo] === '');
                return (
                  <div key={String(c.campo)} className="px-5 py-3 flex items-center gap-3">
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs font-bold ${
                      noContesta ? 'bg-gray-100 text-gray-400' :
                      cumple     ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-400'
                    }`}>
                      {noContesta ? '?' : cumple ? '✓' : '✗'}
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-gray-700">{c.label}</p>
                    </div>
                    <span className={`text-xs font-semibold whitespace-nowrap ${cumple ? 'text-green-700' : 'text-gray-300'}`}>
                      +{earned}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      {/* Interpretación de niveles */}
      <div className="card p-5 bg-gray-50">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Interpretación de niveles</p>
        <div className="space-y-2">
          {([['Alto', 'bg-guinda-800', 'text-guinda-900', '75 – 100 pts.'], ['Medio', 'bg-guinda-400', 'text-guinda-700', '25 – 74 pts.'], ['Bajo', 'bg-guinda-200', 'text-guinda-500', '0 – 24 pts.']] as const).map(([lbl, bar, txt, rng]) => (
            <div key={lbl} className="flex items-center gap-3">
              <span className={`w-16 text-xs font-medium ${txt} text-right`}>{lbl}</span>
              <div className="flex-1 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                <div className={`h-full ${bar} rounded-full`} style={{ width: lbl === 'Alto' ? '87%' : lbl === 'Medio' ? '50%' : '12%' }} />
              </div>
              <span className="text-xs text-gray-500 w-24">{rng}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
