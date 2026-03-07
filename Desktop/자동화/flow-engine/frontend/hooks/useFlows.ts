import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { WorkflowDefinition, ListResponse, CreateResponse, ExecuteResponse } from '@/lib/types';

export function useFlows() {
  return useQuery({
    queryKey: ['flows'],
    queryFn: () => api.get<ListResponse<WorkflowDefinition>>('/flows'),
  });
}

export function useFlow(id: string | undefined) {
  return useQuery({
    queryKey: ['flows', id],
    queryFn: () => api.get<WorkflowDefinition>(`/flows/${id}`),
    enabled: !!id,
  });
}

export function useSaveFlow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (workflow: WorkflowDefinition) =>
      api.post<CreateResponse>('/flows', workflow),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['flows'] }),
  });
}

export function useDeleteFlow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/flows/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['flows'] }),
  });
}

export function useExecuteFlow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body?: Record<string, unknown> }) =>
      api.post<ExecuteResponse>(`/flows/${id}/execute`, body || {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['executions'] }),
  });
}
