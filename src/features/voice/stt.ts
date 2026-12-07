import { Platform } from "react-native";

export type SttResult = {
  transcript: string;
  available: boolean;
  message?: string;
};

/**
 * Attempt on-device speech recognition. Never uploads audio to Morrow/LLM —
 * only returns local transcript text for the existing companion-chat path.
 */
export async function startListeningOnce(): Promise<SttResult> {
  try {
    const mod = await import("expo-speech-recognition");
    const ExpoSpeechRecognitionModule = mod.ExpoSpeechRecognitionModule;

    const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!perm.granted) {
      return {
        transcript: "",
        available: false,
        message: "Microphone / speech permission is needed. You can keep typing.",
      };
    }

    return await new Promise<SttResult>((resolve) => {
      let settled = false;
      const finish = (result: SttResult) => {
        if (settled) return;
        settled = true;
        try {
          ExpoSpeechRecognitionModule.abort();
        } catch {
          // ignore
        }
        resolve(result);
      };

      const resultSub = ExpoSpeechRecognitionModule.addListener(
        "result",
        (event) => {
          const first = event.results?.[0] as
            | { transcript?: string }
            | undefined;
          const text = first?.transcript?.trim() ?? "";
          if (text) {
            finish({ transcript: text, available: true });
          }
        },
      );
      const errorSub = ExpoSpeechRecognitionModule.addListener(
        "error",
        (event) => {
          finish({
            transcript: "",
            available: false,
            message:
              event.error === "not-allowed"
                ? "Speech recognition blocked. Type your message instead."
                : "Speech recognition unavailable on this device. Type instead.",
          });
        },
      );
      const endSub = ExpoSpeechRecognitionModule.addListener("end", () => {
        finish({
          transcript: "",
          available: true,
          message: "No speech detected — try again or type.",
        });
      });

      try {
        ExpoSpeechRecognitionModule.start({
          lang: "en-US",
          interimResults: false,
          continuous: false,
        });
      } catch {
        resultSub.remove();
        errorSub.remove();
        endSub.remove();
        finish({
          transcript: "",
          available: false,
          message:
            Platform.OS === "android"
              ? "Speech recognition needs a development build. Type for now."
              : "Speech recognition unavailable. Type instead.",
        });
        return;
      }

      setTimeout(() => {
        resultSub.remove();
        errorSub.remove();
        endSub.remove();
        finish({
          transcript: "",
          available: true,
          message: "Listening timed out — try again or type.",
        });
      }, 12_000);
    });
  } catch {
    return {
      transcript: "",
      available: false,
      message:
        "Voice input needs a native build with speech recognition. Keep typing for now.",
    };
  }
}
