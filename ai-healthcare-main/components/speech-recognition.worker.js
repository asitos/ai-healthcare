// @ts-check
import { pipeline } from "@huggingface/transformers";

const modelId = "onnx-community/whisper-tiny";
const modelRevision = "ff4177021cc41f7db950912b73ea4fdf7d01d8e7";
/** @type {Promise<import("@huggingface/transformers").AutomaticSpeechRecognitionPipeline> | null} */
let transcriberPromise = null;

/** @param {number} requestId */
function getTranscriber(requestId) {
  if (!transcriberPromise) {
    transcriberPromise = pipeline(
      "automatic-speech-recognition",
      modelId,
      {
        revision: modelRevision,
        device: "wasm",
        dtype: "q4",
        progress_callback: (progress) => {
          const message =
            progress.status === "ready"
              ? "Transcribing on your device…"
              : progress.status === "progress_total"
                ? `Downloading local speech model (${Math.round(progress.progress)}%)…`
                : "Loading local speech model…";
          self.postMessage(/** @type {import("../lib/local-speech").LocalSpeechResponse} */ ({
            id: requestId,
            type: "progress",
            message,
          }));
        },
      },
    ).catch((error) => {
      transcriberPromise = null;
      throw error;
    });
  }
  return transcriberPromise;
}

self.onmessage = (event) => {
  const { id, audio, language } =
    /** @type {import("../lib/local-speech").LocalSpeechRequest} */ (event.data);
  void (async () => {
    try {
      const transcriber = await getTranscriber(id);
      const result = await transcriber(audio, {
        language: language === "hi" ? "hindi" : "english",
        task: "transcribe",
      });
      const transcript = result.text.trim();
      if (!transcript) throw new Error("No speech was recognized. Try a clearer recording.");
      self.postMessage(/** @type {import("../lib/local-speech").LocalSpeechResponse} */ ({
        id,
        type: "result",
        transcript,
      }));
    } catch (error) {
      self.postMessage(/** @type {import("../lib/local-speech").LocalSpeechResponse} */ ({
        id,
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "On-device speech recognition failed.",
      }));
    }
  })();
};
