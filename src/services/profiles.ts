import { supabase } from '../lib/supabase';

export interface ReporterProfile {
  estadoId: string;
  nombre: string;
}

interface ReporterProfileRow {
  estado_id: string | null;
  nombre: string | null;
}

// Admin-only reference for the enlace shown in administrative views. RLS lets
// admins read every profile; reporters never call this query.
export async function getReporterProfiles(): Promise<ReporterProfile[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('estado_id,nombre')
    .eq('role', 'reporter')
    .not('estado_id', 'is', null);

  if (error) throw error;

  return (data as ReporterProfileRow[]).map(r => ({
    estadoId: r.estado_id!,
    nombre: r.nombre?.trim() ?? '',
  }));
}
