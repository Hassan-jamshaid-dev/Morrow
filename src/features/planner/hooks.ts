import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/features/auth/hooks/useAuth";

import * as api from "./api";
import { addDays, startOfWeek } from "./dates";

export function useSubjects() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["subjects", user?.id],
    queryFn: () => api.listSubjects(user!.id),
    enabled: Boolean(user?.id),
  });
}

export function useTasksForRange(anchor: Date, mode: "day" | "week") {
  const { user } = useAuth();
  const from = mode === "day" ? anchor : startOfWeek(anchor);
  const to = mode === "day" ? anchor : addDays(startOfWeek(anchor), 6);

  return useQuery({
    queryKey: [
      "tasks",
      user?.id,
      mode,
      from.toISOString().slice(0, 10),
      to.toISOString().slice(0, 10),
    ],
    queryFn: () => api.listTasks(user!.id, { from, to }),
    enabled: Boolean(user?.id),
  });
}

export function useOpenTasks() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["tasks", user?.id, "open"],
    queryFn: () => api.listTasks(user!.id, { status: "open" }),
    enabled: Boolean(user?.id),
  });
}

export function useTask(taskId: string | undefined) {
  return useQuery({
    queryKey: ["task", taskId],
    queryFn: () => api.getTask(taskId!),
    enabled: Boolean(taskId),
  });
}

export function useSubtasks(taskId: string | undefined) {
  return useQuery({
    queryKey: ["subtasks", taskId],
    queryFn: () => api.listSubtasks(taskId!),
    enabled: Boolean(taskId),
  });
}

export function usePlannerMutations() {
  const queryClient = useQueryClient();
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["tasks"] });
    queryClient.invalidateQueries({ queryKey: ["task"] });
    queryClient.invalidateQueries({ queryKey: ["subtasks"] });
    queryClient.invalidateQueries({ queryKey: ["subjects"] });
  };

  return {
    invalidate,
    createSubject: useMutation({
      mutationFn: api.createSubject,
      onSuccess: invalidate,
    }),
    updateSubject: useMutation({
      mutationFn: ({
        id,
        patch,
      }: {
        id: string;
        patch: Parameters<typeof api.updateSubject>[1];
      }) => api.updateSubject(id, patch),
      onSuccess: invalidate,
    }),
    createTask: useMutation({
      mutationFn: api.createTask,
      onSuccess: invalidate,
    }),
    updateTask: useMutation({
      mutationFn: ({
        id,
        patch,
      }: {
        id: string;
        patch: Parameters<typeof api.updateTask>[1];
      }) => api.updateTask(id, patch),
      onSuccess: invalidate,
    }),
    completeTask: useMutation({
      mutationFn: api.completeTask,
      onSuccess: invalidate,
    }),
    reopenTask: useMutation({
      mutationFn: api.reopenTask,
      onSuccess: invalidate,
    }),
    rescheduleTask: useMutation({
      mutationFn: ({ id, dueAt }: { id: string; dueAt: string | null }) =>
        api.rescheduleTask(id, dueAt),
      onSuccess: invalidate,
    }),
    deleteTask: useMutation({
      mutationFn: api.deleteTask,
      onSuccess: invalidate,
    }),
    createSubtask: useMutation({
      mutationFn: api.createSubtask,
      onSuccess: invalidate,
    }),
    toggleSubtask: useMutation({
      mutationFn: ({ id, isCompleted }: { id: string; isCompleted: boolean }) =>
        api.toggleSubtask(id, isCompleted),
      onSuccess: invalidate,
    }),
    deleteSubtask: useMutation({
      mutationFn: api.deleteSubtask,
      onSuccess: invalidate,
    }),
  };
}
