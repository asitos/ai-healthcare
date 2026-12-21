export type LocalSpeechLanguage = "en" | "hi";

export type LocalSpeechRequest = {
  id: number;
  audio: Float32Array;
  language: LocalSpeechLanguage;
};

export type LocalSpeechResponse =
  | { id: number; type: "progress"; message: string }
  | { id: number; type: "result"; transcript: string }
  | { id: number; type: "error"; message: string };
