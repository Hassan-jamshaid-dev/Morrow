import { supabase } from "@/lib/supabase";

export type StudyPlanDraft = {
  type?: string;
  title: string;
  summary: string;
  tasks: Array<{
    title: string;
    estimated_minutes: number;
    notes?: string;
  }>;
  fallback?: boolean;
};

export async function generateStudyPlan(input: {
  goal: string;
  days?: number;
}): Promise<{ draft: StudyPlanDraft; warning?: string }> {
  const { data, error } = await supabase.functions.invoke<{
    draft: StudyPlanDraft;
    warning?: string;
  }>("generate-study-plan", { body: { goal: input.goal, days: input.days ?? 3 } });
  if (error) throw error;
  return {
    draft: data.draft,
    warning: data.warning,
  };
}

export async function approveStudyPlan(draft: StudyPlanDraft) {
  const { data, error } = await supabase.rpc("approve_study_plan", {
    p_draft: draft,
  });
  if (error) throw error;
  return data as {
    created_count: number;
    task_ids: string[];
    plan_title: string;
  };
}
