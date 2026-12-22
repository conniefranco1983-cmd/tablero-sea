import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getTextos, saveTexto } from '../services/textos';
import type { Subseccion } from '../lib/textosTablero';
import { qk } from './queryKeys';

export function useTextos(periodoId: string | undefined) {
  return useQuery({
    queryKey: qk.textos(periodoId),
    queryFn: () => getTextos(periodoId!),
    enabled: !!periodoId,
  });
}

export function useSaveTexto() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { estadoId: string; periodoId: string; sub: Subseccion; texto: string }) =>
      saveTexto(v.estadoId, v.periodoId, v.sub, v.texto),
    onSuccess: (_data, v) => qc.invalidateQueries({ queryKey: qk.textos(v.periodoId) }),
  });
}
