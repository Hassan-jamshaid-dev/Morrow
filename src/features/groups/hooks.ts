import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/features/auth/hooks/useAuth";

import * as api from "./api";

export function useMyGroups() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["study-groups", user?.id],
    queryFn: api.listMyGroups,
    enabled: Boolean(user?.id),
  });
}

export function useGroupDetail(groupId: string | undefined) {
  const { user } = useAuth();
  const members = useQuery({
    queryKey: ["study-group-members", groupId],
    queryFn: () => api.listMembers(groupId!),
    enabled: Boolean(groupId),
  });
  const tasks = useQuery({
    queryKey: ["study-group-tasks", groupId],
    queryFn: () => api.listGroupTasks(groupId!),
    enabled: Boolean(groupId),
  });

  const queryClient = useQueryClient();
  const createTask = useMutation({
    mutationFn: (input: { title: string; dueAt?: string | null }) =>
      api.createGroupTask({
        groupId: groupId!,
        userId: user!.id,
        title: input.title,
        dueAt: input.dueAt,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["study-group-tasks", groupId] });
    },
  });

  return { members, tasks, createTask };
}

export function useGroupMutations() {
  const queryClient = useQueryClient();
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["study-groups"] });

  return {
    create: useMutation({
      mutationFn: api.createGroup,
      onSuccess: invalidate,
    }),
    join: useMutation({
      mutationFn: api.joinGroup,
      onSuccess: invalidate,
    }),
  };
}
