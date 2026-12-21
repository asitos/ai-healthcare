import {
  pipeline,
  type AutomaticSpeechRecognitionPipeline,
} from "@huggingface/transformers";
import type {
  LocalSpeechRequest,
  LocalSpeechResponse,
} from "@/lib/local-speech";

const modelId = "onnx-community/whisper-tiny";
const modelRevision = "ff4177021cc41f7db950912b73ea4fdf7d01d8e7";
let transcriberPromise: Promise<AutomaticSpeechRecognitionPipeline> | null = null;

function getTranscriber(requestId: number) {
  if (!transcriberPromise) {
    transcriberPromise = pipeline(
      "automatic-speech-recognition",
      modelId,
      {
        revision: modelRevision,
        dtype: "q4",
        progress_callback: (progress) => {
          const message =
            progress.status === "ready"
              ? "Transcribing on your device…"
              : progress.status === "progress_total"
                ? `Downloading local speech model (${Math.round(progress.progress)}%)…`
                : "Loading local speech model…";
          self.postMessage({
            id: requestId,
            type: "progress",
            message,
          } satisfies LocalSpeechResponse);
        },
      },
    ).catch((error: unknown) => {
      transcriberPromise = null;
      throw error;
    });
  }
  return transcriberPromise;
}

self.onmessage = (event: MessageEvent<LocalSpeechRequest>) => {
  const { id, audio, language } = event.data;
  void (async () => {
    try {
      const transcriber = await getTranscriber(id);
      const result = await transcriber(audio, {
        language: language === "hi" ? "hindi" : "english",
        task: "transcribe",
      });
      const transcript = result.text.trim();
      if (!transcript) throw new Error("No speech was recognized. Try a clearer recording.");
      self.postMessage({
        id,
        type: "result",
        transcript,
      } satisfies LocalSpeechResponse);
    } catch (error) {
      self.postMessage({
        id,
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "On-device speech recognition failed.",
      } satisfies LocalSpeechResponse);
    }
  })();
};
