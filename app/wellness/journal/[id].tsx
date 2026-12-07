import { JournalEditor } from "@/features/wellness/JournalEditor";
import { useLocalSearchParams } from "expo-router";

export default function JournalEditScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <JournalEditor entryId={typeof id === "string" ? id : undefined} />;
}
