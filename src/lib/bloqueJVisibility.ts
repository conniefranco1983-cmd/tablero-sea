// Fuente única de la visibilidad condicional del Bloque J: qué campos hijos
// están activos según sus padres. Espeja EXACTAMENTE la visibilidad del
// formulario (BloqueJ.tsx) y de reqH en completeness.ts.
//
// El arrastre entre períodos clona el form_data del período anterior (incluidos
// hijos que luego quedan huérfanos cuando el reportero cambia un padre a "No").
// scoreItems y la exportación leen el Bloque J a través de sanitizeBloqueJ para
// que esos huérfanos no sumen puntaje ni salgan en el CSV. No se modifica el
// dato persistido: es un saneo en lectura.
import type { BloqueJData } from '../types';
import { emptyFormData } from '../data/mockReports';

// Valores vacíos canónicos por campo, para restablecer los hijos inactivos.
const EMPTY_J = emptyFormData('', '').bloque_j;

// Grupos de hijos que cada padre controla. Si el padre está inactivo, los hijos
// del grupo se restablecen a su valor vacío.
type Key = keyof BloqueJData;

function reset(j: BloqueJData, keys: Key[]): void {
  for (const k of keys) (j[k] as BloqueJData[Key]) = EMPTY_J[k];
}

// Devuelve una copia del Bloque J con los hijos condicionales inactivos vaciados.
export function sanitizeBloqueJ(src: BloqueJData): BloqueJData {
  const j: BloqueJData = { ...src };

  // §1 PI-PEA
  if (j.pipea_aprobado !== true) {
    reset(j, [
      'pipea_fecha_aprob', 'pipea_ejec', 'pipea_fecha_inicio', 'pipea_fecha_prog',
      'pipea_num_estrategias', 'pipea_num_lineas', 'pipea_elem_progr', 'pipea_elem_progr_desc',
      'pipea_num_inst', 'pipea_inst_list',
    ]);
  } else {
    if (j.pipea_ejec !== 'en_ejecucion') reset(j, ['pipea_fecha_inicio']);
    if (j.pipea_ejec !== 'no_iniciado') reset(j, ['pipea_fecha_prog']);
    if (j.pipea_elem_progr !== true) reset(j, ['pipea_elem_progr_desc']);
  }
  if (j.pipea_aprobado !== false) {
    reset(j, ['pipea_no_motivos', 'pipea_no_fecha_estim', 'pipea_no_fecha']);
  } else if (j.pipea_no_fecha_estim !== true) {
    reset(j, ['pipea_no_fecha']);
  }

  // §2 Seguimiento — la sección se anula cuando no hay PI-PEA aprobado.
  if (j.pipea_aprobado === false) {
    reset(j, [
      'impl_mec_seg', 'impl_link_mec_seg', 'impl_frec_recop',
      'impl_informes_seg', 'impl_link_informes_seg', 'impl_cc_informes_seg', 'impl_num_informes_publ',
    ]);
  } else {
    if (j.impl_mec_seg !== true) reset(j, ['impl_link_mec_seg', 'impl_frec_recop']);
    if (j.impl_informes_seg !== true) {
      reset(j, ['impl_link_informes_seg', 'impl_cc_informes_seg', 'impl_num_informes_publ']);
    }
  }

  // §3 Presupuesto
  if (j.presup_inst !== true) {
    reset(j, ['presup_monto_2026', 'presup_publ', 'presup_link_publ', 'presup_metod', 'presup_metod_link']);
  } else {
    if (j.presup_publ !== true) reset(j, ['presup_link_publ']);
    if (j.presup_metod !== true) reset(j, ['presup_metod_link']);
  }

  // §4 Indicadores
  if (j.indic_cc !== true) {
    reset(j, [
      'indic_num', 'indic_problem_corr', 'indic_obj_anti', 'indic_act_inst',
      'indic_instr_vinc', 'indic_elem_progr', 'indic_ejes', 'indic_obj_esp',
      'indic_prior', 'indic_estr', 'indic_lin_acc', 'indic_tipo_herr', 'indic_link_herr',
    ]);
  }
  if (j.indic_informes !== true) reset(j, ['indic_frec_informes', 'indic_link_informes']);
  if (j.indic_fichas !== true) {
    reset(j, [
      'indic_ficha_nombre', 'indic_ficha_metodo', 'indic_ficha_frec',
      'indic_ficha_medio', 'indic_ficha_linea', 'indic_ficha_meta',
    ]);
  }

  // §5 Seguimiento y evaluación
  if (j.se_metod_cc !== true) reset(j, ['se_metod_fecha', 'se_metod_link']);
  if (j.eval_cons !== true) reset(j, ['eval_periodo']);
  if (j.eval_pea !== true) {
    reset(j, [
      'eval_informes', 'eval_link_infor', 'eval_metod', 'eval_hallazgos', 'eval_estrateg', 'eval_ruta',
    ]);
  } else if (j.eval_informes !== true) {
    reset(j, ['eval_link_infor', 'eval_metod', 'eval_hallazgos', 'eval_estrateg', 'eval_ruta']);
  }

  return j;
}
