import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Execution, ListResponse } from '@/lib/types';

export function useExecutions(flowId?: string, refetchInterval?: number) {
  return useQuery({
    queryKey: ['executions', 'list', flowId],
    queryFn: () => {
      const params: Record<string, string> = {};
      if (flowId) params.flow_id = flowId;
      return api.get<ListResponse<Execution>>('/executions', params);
    },
    refetchInterval: refetchInterval || false,
  });
}

export function useExecution(id: string | undefined, refetchInterval?: number) {
  return useQuery({
    queryKey: ['executions', 'detail', id],
    queryFn: () => api.get<Execution>(`/executions/${id}`),
    enabled: !!id,
    refetchInterval: refetchInterval
      ? (query) => {
          const status = query.state.data?.status;
          if (status === 'COMPLETED' || status === 'FAILED') return false;
          return refetchInterval;
        }
      : false,
  });
}
