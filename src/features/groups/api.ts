import {
  supabase,
  type StudyGroup,
  type StudyGroupMember,
  type StudyGroupTask,
} from "@/lib/supabase";

export async function listMyGroups(): Promise<StudyGroup[]> {
  const { data, error } = await supabase.rpc("list_my_study_groups");
  if (error) throw error;
  return (data ?? []) as StudyGroup[];
}

export async function createGroup(name: string) {
  const { data, error } = await supabase.rpc("create_study_group", {
    p_name: name,
  });
  if (error) throw error;
  return data as { group: StudyGroup; invite_code: string };
}

export async function joinGroup(inviteCode: string): Promise<StudyGroup> {
  const { data, error } = await supabase.rpc("join_study_group", {
    p_invite_code: inviteCode,
  });
  if (error) throw error;
  return data as StudyGroup;
}

export async function listMembers(groupId: string): Promise<StudyGroupMember[]> {
  const { data, error } = await supabase
    .from("study_group_members")
    .select("*")
    .eq("group_id", groupId)
    .order("joined_at");
  if (error) throw error;
  return data ?? [];
}

export async function listGroupTasks(groupId: string): Promise<StudyGroupTask[]> {
  const { data, error } = await supabase
    .from("study_group_tasks")
    .select("*")
    .eq("group_id", groupId)
    .order("due_at", { ascending: true, nullsFirst: false });
  if (error) throw error;
  return data ?? [];
}

export async function createGroupTask(input: {
  groupId: string;
  userId: string;
  title: string;
  dueAt?: string | null;
}): Promise<StudyGroupTask> {
  const { data, error } = await supabase
    .from("study_group_tasks")
    .insert({
      group_id: input.groupId,
      created_by: input.userId,
      title: input.title.trim(),
      due_at: input.dueAt ?? null,
    })
    .select("*")
    .single();
  if (error) throw error;
  return data;
}
