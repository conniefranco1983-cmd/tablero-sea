import { supabase } from '../lib/supabase';
import type { Subseccion, TextosEstado } from '../lib/textosTablero';

export type TextosPorEstado = Record<string, TextosEstado>;

// Tabla aparte de `reportes`: el enlace puede leer su fila completa de
// `reportes`, y estos textos son solo para el administrador (RLS).
export async function getTextos(periodoId: string): Promise<TextosPorEstado> {
  const { data, error } = await supabase
    .from('textos_tablero')
    .select('estado_id, h1, h2, h4, h5')
    .eq('periodo_id', periodoId);
  if (error) throw error;
  return Object.fromEntries((data as ({ estado_id: string } & TextosEstado)[]).map(r => [r.estado_id, r]));
}

// Guarda un solo texto; los demás de la fila no se tocan.
export async function saveTexto(estadoId: string, periodoId: string, sub: Subseccion, texto: string): Promise<void> {
  const { error } = await supabase
    .from('textos_tablero')
    .upsert({ estado_id: estadoId, periodo_id: periodoId, [sub]: texto }, { onConflict: 'estado_id,periodo_id' });
  if (error) throw error;
}
