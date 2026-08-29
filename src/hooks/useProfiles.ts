import { useQuery } from '@tanstack/react-query';
import { getReporterProfiles } from '../services/profiles';
import { qk } from './queryKeys';

export function useReporterProfiles() {
  return useQuery({ queryKey: qk.reporterProfiles, queryFn: getReporterProfiles });
}
