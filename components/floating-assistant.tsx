"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import {
  Bot,
  Languages,
  LoaderCircle,
  MessageCircle,
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { Language, TriageResult } from "@/lib/ai";

type Message = {
  role: "user" | "assistant";
  text: string;
  specialties?: string[];
};

type RecognitionResult = {
  transcript: string;
};
type RecognitionEvent = {
  results: ArrayLike<ArrayLike<RecognitionResult>>;
};
type RecognitionError = { error: string };
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: RecognitionError) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type RecognitionConstructor = new () => Recognition;
type SpeechWindow = Window & {
  SpeechRecognition?: RecognitionConstructor;
  webkitSpeechRecognition?: RecognitionConstructor;
};

const greetings: Record<Language, string> = {
  en: "Hi, I’m your care guide. Ask a question or use the mic to describe what’s on your mind.",
  hi: "नमस्ते, मैं आपका केयर गाइड हूँ। सवाल पूछें या माइक से अपनी बात बताएं।",
};

export function FloatingAssistant() {
  const [open, setOpen] = useState(false);
  const [language, setLanguage] = useState<Language>("en");
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [error, setError] = useState("");
  const recognitionRef = useRef<Recognition | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const speechWindow = window as SpeechWindow;
    setSpeechSupported(
      Boolean(
        speechWindow.SpeechRecognition ||
          speechWindow.webkitSpeechRecognition,
      ),
    );
    return () => {
      recognitionRef.current?.stop();
      window.speechSynthesis?.cancel();
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy, open]);

  function closeAssistant() {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    window.speechSynthesis?.cancel();
    setListening(false);
    setSpeaking(false);
    setOpen(false);
  }

  function startListening() {
    const speechWindow = window as SpeechWindow;
    const RecognitionApi =
      speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!RecognitionApi) {
      setError("Voice input is not supported in this browser. You can still type.");
      return;
    }

    setError("");
    const recognition = new RecognitionApi();
    recognition.lang = language === "hi" ? "hi-IN" : "en-IN";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript?.trim();
      if (transcript) {
        setInput((current) => (current ? `${current} ${transcript}` : transcript));
      }
    };
    recognition.onerror = (event) => {
      setError(
        event.error === "not-allowed"
          ? "Microphone permission was denied. Allow it in your browser settings or type your message."
          : `Voice input stopped (${event.error}). Please try again or type your message.`,
      );
      setListening(false);
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    try {
      recognition.start();
      setListening(true);
    } catch {
      setListening(false);
      setError("Voice input could not start. Please check microphone permission.");
    }
  }

  function toggleListening() {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    startListening();
  }

  function speak(text: string) {
    if (!("speechSynthesis" in window)) {
      setError("Spoken replies are not available in this browser.");
      return;
    }
    window.speechSynthesis.cancel();
    setSpeaking(false);
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language === "hi" ? "hi-IN" : "en-IN";
    const languagePrefix = language === "hi" ? "hi" : "en";
    const voice = window.speechSynthesis
      .getVoices()
      .find((item) => item.lang.toLowerCase().startsWith(languagePrefix));
    if (voice) utterance.voice = voice;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => {
      setSpeaking(false);
      setError("The selected system voice could not read this reply.");
    };
    window.speechSynthesis.speak(utterance);
  }

  async function sendMessage(event?: FormEvent) {
    event?.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    setInput("");
    setError("");
    setMessages((current) => [...current, { role: "user", text }]);
    setBusy(true);
    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, language }),
      });
      const result = (await response.json()) as
        | TriageResult
        | { error: string };
      if (!response.ok || "error" in result) {
        throw new Error("error" in result ? result.error : "Could not get guidance.");
      }
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          text: result.reply,
          specialties: result.specialties,
        },
      ]);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open && (
        <section
          aria-label="AarogyaPath voice assistant"
          className="mb-3 flex h-[min(640px,calc(100dvh-110px))] w-[min(380px,calc(100vw-32px))] flex-col overflow-hidden rounded-[22px] border border-line bg-white shadow-[0_18px_70px_rgba(26,48,43,0.2)]"
        >
          <header className="flex items-center justify-between border-b border-line bg-white px-4 py-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest text-white">
                <Bot size={19} />
              </span>
              <div>
                <p className="text-[12px] font-semibold text-ink">AarogyaPath care guide</p>
                <p className="text-[9px] text-muted">English · हिन्दी · Not a diagnosis</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Languages size={13} className="mr-1 text-muted" />
              {(["en", "hi"] as const).map((value) => (
                <button
                  key={value}
                  onClick={() => {
                    if (listening) recognitionRef.current?.stop();
                    setLanguage(value);
                    setListening(false);
                  }}
                  aria-pressed={language === value}
                  className={`rounded-md px-2 py-1 text-[9px] font-semibold ${
                    language === value
                      ? "bg-mint text-forest"
                      : "text-muted hover:bg-canvas"
                  }`}
                >
                  {value === "en" ? "EN" : "हि"}
                </button>
              ))}
              <button
                onClick={closeAssistant}
                aria-label="Close assistant"
                className="ml-1 rounded-lg p-1.5 text-muted hover:bg-canvas"
              >
                <X size={16} />
              </button>
            </div>
          </header>

          <div
            aria-live="polite"
            className="flex flex-1 flex-col gap-3 overflow-y-auto bg-[#fbfcfb] p-3.5"
          >
            <div className="max-w-[92%] self-start rounded-2xl rounded-tl-md border border-line bg-white px-3 py-2.5 text-[10px] leading-relaxed text-[#52645d]">
              {greetings[language]}
            </div>
            {messages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                className={`max-w-[92%] rounded-2xl px-3 py-2.5 text-[10px] leading-relaxed ${
                  message.role === "user"
                    ? "self-end rounded-tr-md bg-forest text-white"
                    : "self-start rounded-tl-md border border-line bg-white text-[#52645d]"
                }`}
              >
                {message.text}
                {message.specialties && message.specialties.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {message.specialties.map((specialty) => (
                      <span
                        key={specialty}
                        className="rounded-full bg-mint px-2 py-0.5 text-[8px] font-semibold text-forest"
                      >
                        {specialty}
                      </span>
                    ))}
                  </div>
                )}
                {message.role === "assistant" && (
                  <button
                    onClick={() => {
                      if (speaking) {
                        window.speechSynthesis.cancel();
                        setSpeaking(false);
                      } else {
                        speak(message.text);
                      }
                    }}
                    aria-label="Read reply aloud"
                    className="mt-2 flex items-center gap-1 text-[8px] font-medium text-forest hover:underline"
                  >
                    {speaking ? <VolumeX size={11} /> : <Volume2 size={11} />}
                    {speaking ? "Stop voice" : "Read aloud"}
                  </button>
                )}
              </div>
            ))}
            {busy && (
              <div className="flex items-center gap-1.5 self-start px-2 text-[9px] text-muted">
                <LoaderCircle size={12} className="animate-spin" /> Finding a helpful next step…
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="border-t border-line bg-white p-3">
            {error && (
              <p role="alert" className="mb-2 text-[9px] leading-relaxed text-red-600">
                {error}
              </p>
            )}
            <form
              onSubmit={sendMessage}
              className="flex items-center gap-1.5 rounded-xl border border-[#dfe8e2] p-1.5 focus-within:border-forest"
            >
              <button
                type="button"
                onClick={toggleListening}
                disabled={!speechSupported || busy}
                aria-label={listening ? "Stop voice input" : "Start voice input"}
                title={
                  speechSupported
                    ? listening
                      ? "Stop listening"
                      : "Speak in the selected language"
                    : "Voice input is not supported in this browser"
                }
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                  listening
                    ? "animate-pulse bg-[#fff0ed] text-[#b05d4f]"
                    : "text-forest hover:bg-mint"
                } disabled:cursor-not-allowed disabled:opacity-40`}
              >
                {listening ? <MicOff size={15} /> : <Mic size={15} />}
              </button>
              <input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                maxLength={2000}
                aria-label="Type or dictate a message"
                placeholder={
                  language === "hi" ? "अपनी बात लिखें या बोलें…" : "Type or speak a message…"
                }
                className="min-w-0 flex-1 bg-transparent px-1 py-2 text-[10px] text-ink outline-none placeholder:text-[#9aa7a1]"
              />
              <button
                type="submit"
                disabled={!input.trim() || busy}
                aria-label="Send message"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-forest text-white hover:bg-[#185c47] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Send size={13} />
              </button>
            </form>
            <p className="mt-1.5 px-1 text-[8px] leading-relaxed text-muted">
              {speechSupported
                ? "Voice input is handled by your browser’s speech service; audio is not sent to AarogyaPath."
                : "Voice input is unavailable in this browser. You can still type."}
              {" "}For emergencies, call 112.
            </p>
          </div>
        </section>
      )}

      <button
        onClick={() => (open ? closeAssistant() : setOpen(true))}
        aria-label={open ? "Close care assistant" : "Open care assistant"}
        aria-expanded={open}
        className="ml-auto flex items-center gap-2 rounded-full bg-forest px-4 py-3 text-white shadow-[0_8px_24px_rgba(28,112,87,0.35)] transition hover:-translate-y-0.5 hover:bg-[#185c47]"
      >
        {open ? <X size={18} /> : <MessageCircle size={19} />}
        <span className="text-[11px] font-semibold">
          {open ? "Close" : "Ask AarogyaPath"}
        </span>
      </button>
    </div>
  );
}
