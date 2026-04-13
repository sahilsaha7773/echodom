import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createProject, fetchProjects, fetchSessions, fetchEvents } from '../api/dashboard';

export function useProjects() {
  return useQuery({
    queryKey: ['projects'],
    queryFn: () => fetchProjects(),
  });
}

export function useCreateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createProject,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}

export function useSessions(projectId: string) {
  return useQuery({
    queryKey: ['sessions', projectId],
    queryFn: () => fetchSessions(projectId),
    enabled: !!projectId,
  });
}

export function useEvents(sessionId: string) {
  return useQuery({
    queryKey: ['events', sessionId],
    queryFn: () => fetchEvents(sessionId),
    enabled: !!sessionId,
  });
}
