import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import AsyncStorage from "@react-native-async-storage/async-storage";

import { completeHabit } from "@/features/habits/api";
import { createTask } from "@/features/planner/api";
import { useDraftStore } from "@/features/offline/drafts";
import { supabase } from "@/lib/supabase";

export type QueuedMutation =
  | {
      id: string;
      type: "complete_habit";
      habitId: string;
      completionDate: string;
      idempotencyKey: string;
      createdAt: string;
    }
  | {
      id: string;
      type: "complete_goal";
      goalId: string;
      idempotencyKey: string;
      createdAt: string;
    }
  | {
      id: string;
      type: "create_task";
      draftId: string;
      userId: string;
      title: string;
      notes: string;
      subjectId?: string | null;
      priority?: "low" | "medium" | "high";
      dueAt?: string | null;
      createdAt: string;
    };

type QueueState = {
  items: QueuedMutation[];
  enqueue: (item: QueuedMutation) => void;
  remove: (id: string) => void;
};

export const useMutationQueue = create<QueueState>()(
  persist(
    (set) => ({
      items: [],
      enqueue: (item) =>
        set((state) => ({
          items: [...state.items.filter((row) => row.id !== item.id), item],
        })),
      remove: (id) =>
        set((state) => ({ items: state.items.filter((row) => row.id !== id) })),
    }),
    {
      name: "morrow-mutation-queue",
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);

/**
 * Replay queued mutations with the same idempotency keys.
 * Local XP/coins are never treated as authoritative.
 */
export async function flushMutationQueue() {
  const { items, remove } = useMutationQueue.getState();
  const results: { id: string; ok: boolean; error?: string }[] = [];

  for (const item of items) {
    try {
      if (item.type === "complete_habit") {
        await completeHabit({
          habitId: item.habitId,
          completionDate: item.completionDate,
          idempotencyKey: item.idempotencyKey,
        });
      } else if (item.type === "complete_goal") {
        const { error } = await supabase.rpc("complete_goal", {
          p_goal_id: item.goalId,
          p_idempotency_key: item.idempotencyKey,
        });
        if (error) throw error;
      } else if (item.type === "create_task") {
        await createTask({
          userId: item.userId,
          title: item.title,
          notes: item.notes,
          subjectId: item.subjectId,
          priority: item.priority,
          dueAt: item.dueAt,
        });
        useDraftStore.getState().removeTaskDraft(item.draftId);
      }
      remove(item.id);
      results.push({ id: item.id, ok: true });
    } catch (error) {
      results.push({
        id: item.id,
        ok: false,
        error: error instanceof Error ? error.message : "Replay failed",
      });
    }
  }

  return results;
}
