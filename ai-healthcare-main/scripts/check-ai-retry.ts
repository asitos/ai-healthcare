import assert from "node:assert/strict";
import { triageSymptoms } from "../lib/ai";

const originalFetch = globalThis.fetch;
const originalEnv = {
  AI_PROVIDER: process.env.AI_PROVIDER,
  AI_MODEL: process.env.AI_MODEL,
  GEMINI_API_KEY: process.env.GEMINI_API_KEY,
};

async function main() {
  process.env.AI_PROVIDER = "gemini";
  process.env.AI_MODEL = "test-model";
  process.env.GEMINI_API_KEY = "test-key";

  try {
    let attempts = 0;
    globalThis.fetch = async () => {
      attempts += 1;
      if (attempts === 1) return Response.json({}, { status: 503 });
      return Response.json({
        candidates: [{ content: { parts: [{ text: "Please speak with a clinician." }] } }],
      });
    };

    const recovered = await triageSymptoms("mild headache");
    assert.equal(recovered.source, "gemini");
    assert.equal(attempts, 2);

    attempts = 0;
    globalThis.fetch = async () => {
      attempts += 1;
      return Response.json({}, { status: 503 });
    };

    const exhausted = await triageSymptoms("mild headache");
    assert.equal(exhausted.source, "local");
    assert.equal(attempts, 3);

    attempts = 0;
    globalThis.fetch = async () => {
      attempts += 1;
      if (attempts === 1) throw new DOMException("Timed out", "TimeoutError");
      return Response.json({
        candidates: [{ content: { parts: [{ text: "Please speak with a clinician." }] } }],
      });
    };

    const recoveredFromTimeout = await triageSymptoms("mild headache");
    assert.equal(recoveredFromTimeout.source, "gemini");
    assert.equal(attempts, 2);
    console.log("AI retry checks passed.");
  } finally {
    globalThis.fetch = originalFetch;
    for (const [name, value] of Object.entries(originalEnv)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
}

void main();
