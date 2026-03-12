import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import api from '@/lib/api';

interface Envelope<T> {
  data: T;
  meta: { total: number; page: number; limit: number; pages: number };
  error: { code: string; message: string; status: number } | null;
}

export function useCandidates() {
  return useQuery({
    queryKey: ['candidates'],
    queryFn: async (): Promise<Envelope<Array<Record<string, unknown>>>> => (await api.get('/candidates')).data,
  });
}

export function useCandidate(id: string) {
  return useQuery({
    queryKey: ['candidate', id],
    queryFn: async (): Promise<Envelope<Record<string, unknown>>> => (await api.get(`/candidates/${id}`)).data,
  });
}

export function useCreateCandidate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Record<string, unknown>): Promise<Envelope<Record<string, unknown>>> =>
      (await api.post('/candidates', payload)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['candidates'] }),
  });
}

export function useUpdateCandidate(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Record<string, unknown>): Promise<Envelope<Record<string, unknown>>> =>
      (await api.patch(`/candidates/${id}`, payload)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['candidate', id] }),
  });
}

export function useJobs() {
  return useQuery({
    queryKey: ['jobs'],
    queryFn: async (): Promise<Envelope<Array<Record<string, unknown>>>> => (await api.get('/jobs')).data,
  });
}

export function useJob(id: string) {
  return useQuery({
    queryKey: ['job', id],
    queryFn: async (): Promise<Envelope<Record<string, unknown>>> => (await api.get(`/jobs/${id}`)).data,
  });
}

export function useCreateJob() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Record<string, unknown>): Promise<Envelope<Record<string, unknown>>> =>
      (await api.post('/jobs', payload)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['jobs'] }),
  });
}

export function useApplications() {
  return useQuery({
    queryKey: ['applications'],
    queryFn: async (): Promise<Envelope<Array<Record<string, unknown>>>> => (await api.get('/applications')).data,
  });
}

export function useMoveApplication(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (newStageId: string): Promise<Envelope<Record<string, unknown>>> =>
      (await api.patch(`/applications/${id}`, { stage_id: newStageId })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['applications'] }),
  });
}

export function useEmailSequences() {
  return useQuery({
    queryKey: ['email_sequences'],
    queryFn: async (): Promise<Envelope<Array<Record<string, unknown>>>> => (await api.get('/email_sequences')).data,
  });
}

export function useEmailSequence(id: string) {
  return useQuery({
    queryKey: ['email_sequence', id],
    queryFn: async (): Promise<Envelope<Record<string, unknown>>> => (await api.get(`/email_sequences/${id}`)).data,
  });
}

export function useApproveMessage(runId: string) {
  return useMutation({
    mutationFn: async (payload: Record<string, unknown>): Promise<Envelope<Record<string, unknown>>> =>
      (await api.post(`/agents/runs/${runId}/resume`, payload)).data,
  });
}

export function useAgentRuns() {
  return useQuery({
    queryKey: ['agent_runs'],
    queryFn: async (): Promise<Envelope<Array<Record<string, unknown>>>> => (await api.get('/agents/runs')).data,
  });
}

export function useAgentMetrics() {
  return useQuery({
    queryKey: ['agent_metrics'],
    queryFn: async (): Promise<Envelope<Record<string, unknown>>> => (await api.get('/agents/metrics')).data,
  });
}

export function useDocuments() {
  return useQuery({
    queryKey: ['documents'],
    queryFn: async (): Promise<Envelope<Array<Record<string, unknown>>>> => (await api.get('/documents')).data,
  });
}

export function useUploadDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Record<string, unknown>): Promise<Envelope<Record<string, unknown>>> =>
      (await api.post('/documents', payload)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['documents'] }),
  });
}

export function useDashboardMetrics() {
  return useQuery({
    queryKey: ['dashboard_metrics'],
    queryFn: async (): Promise<Envelope<Record<string, unknown>>> => (await api.get('/agents/metrics')).data,
  });
}

export function usePipelineMetrics(jobId: string) {
  return useQuery({
    queryKey: ['pipeline_metrics', jobId],
    queryFn: async (): Promise<Envelope<Record<string, unknown>>> => (await api.get(`/jobs/${jobId}`)).data,
  });
}
