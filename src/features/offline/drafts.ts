import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import AsyncStorage from "@react-native-async-storage/async-storage";

export type TaskDraft = {
  id: string;
  title: string;
  notes: string;
  updatedAt: string;
};

export type JournalDraft = {
  id: string;
  title: string;
  body: string;
  tagsText: string;
  updatedAt: string;
};

type DraftState = {
  taskDrafts: TaskDraft[];
  journalDrafts: JournalDraft[];
  upsertTaskDraft: (draft: Omit<TaskDraft, "updatedAt"> & { updatedAt?: string }) => void;
  removeTaskDraft: (id: string) => void;
  upsertJournalDraft: (
    draft: Omit<JournalDraft, "updatedAt"> & { updatedAt?: string },
  ) => void;
  removeJournalDraft: (id: string) => void;
};

export const useDraftStore = create<DraftState>()(
  persist(
    (set) => ({
      taskDrafts: [],
      journalDrafts: [],
      upsertTaskDraft: (draft) =>
        set((state) => {
          const next = {
            ...draft,
            updatedAt: draft.updatedAt ?? new Date().toISOString(),
          };
          const others = state.taskDrafts.filter((d) => d.id !== draft.id);
          return { taskDrafts: [next, ...others].slice(0, 20) };
        }),
      removeTaskDraft: (id) =>
        set((state) => ({
          taskDrafts: state.taskDrafts.filter((d) => d.id !== id),
        })),
      upsertJournalDraft: (draft) =>
        set((state) => {
          const next = {
            ...draft,
            updatedAt: draft.updatedAt ?? new Date().toISOString(),
          };
          const others = state.journalDrafts.filter((d) => d.id !== draft.id);
          return { journalDrafts: [next, ...others].slice(0, 20) };
        }),
      removeJournalDraft: (id) =>
        set((state) => ({
          journalDrafts: state.journalDrafts.filter((d) => d.id !== id),
        })),
    }),
    {
      name: "morrow-drafts",
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
