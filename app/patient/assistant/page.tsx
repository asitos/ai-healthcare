"use client";

import { FormEvent, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { MarkdownContent } from "@/components/markdown-content";
import { Bot, LoaderCircle, Send, Sparkles, UserRound } from "lucide-react";
import type { Language, TriageResult } from "@/lib/ai";

type Message = {
  role: "assistant" | "user";
  text: string;
  specialties?: string[];
  source?: TriageResult["source"];
};

const opening: Record<Language, string> = {
  en: "Hello, I’m here to help you find a sensible next step. Tell me what you’re experiencing, and I can suggest which kind of clinician may be a good place to start. I can’t diagnose or replace a doctor.",
  hi: "नमस्ते, मैं आपको अगला उचित कदम समझने में मदद कर सकता/सकती हूँ। अपने लक्षण बताएं, मैं बता सकता/सकती हूँ कि किस विशेषज्ञ से बात करना उपयोगी हो सकता है। मैं निदान नहीं कर सकता/सकती और डॉक्टर का विकल्प नहीं हूँ।",
};

const prompts: Record<Language, string[]> = {
  en: ["I have recurring knee pain", "I want help managing diabetes", "My eyes feel blurry"],
  hi: ["मेरे घुटने में बार-बार दर्द होता है", "मुझे मधुमेह की देखभाल में मदद चाहिए", "मेरी नज़र धुंधली है"],
};

export default function AssistantPage() {
  const [language, setLanguage] = useState<Language>("en");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);

  async function sendMessage(event?: FormEvent, suggestion?: string) {
    event?.preventDefault();
    const text = (suggestion ?? input).trim();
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
          source: result.source,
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
    <AppShell
      title={language === "hi" ? "आपकी देखभाल के लिए सही अगला कदम" : "Find a helpful next step"}
      subtitle={
        language === "hi"
          ? "अंग्रेज़ी या हिंदी में बात करें। यह सामान्य मार्गदर्शन है, निदान नहीं।"
          : "Talk in English or Hindi. This is general navigation, not a diagnosis."
      }
    >
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <section className="overflow-hidden rounded-[22px] border border-line bg-white shadow-card">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mint text-forest">
                <Bot size={19} />
              </span>
              <div>
                <p className="text-[13px] font-semibold text-ink">AarogyaPath care guide</p>
                <p className="mt-0.5 text-[10px] text-muted">Private by default · Not a medical diagnosis</p>
              </div>
            </div>
            <div className="flex rounded-lg bg-[#f2f6f3] p-1">
              {(["en", "hi"] as const).map((value) => (
                <button
                  key={value}
                  onClick={() => setLanguage(value)}
                  className={`rounded-md px-3 py-1.5 text-[10px] font-semibold ${
                    language === value ? "bg-white text-forest shadow-sm" : "text-muted"
                  }`}
                >
                  {value === "en" ? "English" : "हिन्दी"}
                </button>
              ))}
            </div>
          </div>

          <div className="flex min-h-[420px] flex-col gap-4 bg-[#fbfcfb] p-5 md:p-6">
            <div className="flex max-w-[85%] gap-3">
              <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-mint text-forest">
                <Sparkles size={14} />
              </span>
              <div className="rounded-2xl rounded-tl-md border border-line bg-white px-4 py-3 text-[12px] leading-relaxed text-[#4f625b]">
                {opening[language]}
              </div>
            </div>
            {messages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                className={`flex max-w-[90%] gap-3 ${
                  message.role === "user" ? "ml-auto flex-row-reverse" : ""
                }`}
              >
                <span
                  className={`mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                    message.role === "user"
                      ? "bg-[#eaf0fb] text-[#5b78aa]"
                      : "bg-mint text-forest"
                  }`}
                >
                  {message.role === "user" ? <UserRound size={14} /> : <Bot size={14} />}
                </span>
                <div
                  className={`rounded-2xl px-4 py-3 text-[12px] leading-relaxed ${
                    message.role === "user"
                      ? "rounded-tr-md bg-forest text-white"
                      : "rounded-tl-md border border-line bg-white text-[#4f625b]"
                  }`}
                >
                  {message.role === "assistant" ? (
                    <MarkdownContent content={message.text} />
                  ) : (
                    message.text
                  )}
                  {message.specialties && message.specialties.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {message.specialties.map((specialty) => (
                        <span
                          key={specialty}
                          className="rounded-full bg-mint px-2.5 py-1 text-[10px] font-semibold text-forest"
                        >
                          {specialty}
                        </span>
                      ))}
                    </div>
                  )}
                  {message.source && (
                    <div className="mt-2 text-[9px] text-muted">
                      Guidance source: {message.source === "local" ? "local demo" : message.source}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {busy && (
              <div className="flex items-center gap-2 pl-10 text-[11px] text-muted">
                <LoaderCircle size={14} className="animate-spin" /> Preparing general guidance…
              </div>
            )}
          </div>

          <div className="border-t border-line bg-white p-4 md:p-5">
            {error && <p role="alert" className="mb-2 text-[11px] text-red-600">{error}</p>}
            <form onSubmit={sendMessage} className="flex items-center gap-2 rounded-xl border border-[#dfe8e2] bg-white p-1.5 focus-within:border-forest">
              <input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                maxLength={2000}
                aria-label="Describe your concern"
                placeholder={language === "hi" ? "आपको क्या परेशानी हो रही है?" : "What would you like help with?"}
                className="min-w-0 flex-1 bg-transparent px-3 py-2 text-[12px] text-ink outline-none placeholder:text-[#9aa7a1]"
              />
              <button
                type="submit"
                disabled={!input.trim() || busy}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-forest text-white transition hover:bg-[#185c47] disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Send message"
              >
                <Send size={15} />
              </button>
            </form>
            <p className="mt-2 text-[9px] text-muted">
              If symptoms are severe or urgent, call 112 or seek emergency care now.
            </p>
          </div>
        </section>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-line bg-white p-5 shadow-card">
            <p className="text-[12px] font-semibold text-ink">
              {language === "hi" ? "शुरुआत के लिए" : "Not sure where to start?"}
            </p>
            <p className="mt-1 text-[10px] leading-relaxed text-muted">
              {language === "hi" ? "इनमें से कोई बात पूछें" : "Try one of these prompts"}
            </p>
            <div className="mt-4 flex flex-col gap-2">
              {prompts[language].map((prompt) => (
                <button
                  key={prompt}
                  disabled={busy}
                  onClick={() => void sendMessage(undefined, prompt)}
                  className="rounded-xl border border-line px-3 py-2.5 text-left text-[10px] leading-relaxed text-[#53665f] hover:border-[#c5dace] hover:bg-[#f8faf8] disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
          <div className="rounded-2xl border border-[#f1e4d7] bg-[#fffaf4] p-4">
            <p className="text-[11px] font-semibold text-[#875d3e]">A gentle reminder</p>
            <p className="mt-1.5 text-[10px] leading-relaxed text-[#8b7867]">
              This assistant can suggest care pathways, not diagnose conditions or
              replace a clinician’s advice.
            </p>
          </div>
        </aside>
      </div>
    </AppShell>
  );
}
