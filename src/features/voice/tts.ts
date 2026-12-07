import * as Speech from "expo-speech";

export async function speakCompanionReply(text: string) {
  const cleaned = text.trim().slice(0, 400);
  if (!cleaned) return;
  await Speech.stop();
  Speech.speak(cleaned, {
    language: "en-US",
    rate: 0.92,
    pitch: 1.05,
  });
}

export async function stopSpeaking() {
  await Speech.stop();
}

export async function isSpeaking() {
  return Speech.isSpeakingAsync();
}
