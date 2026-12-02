/**
 * Unified LLM client supporting free-tier providers (Google Gemini AI Studio, Groq, OpenRouter)
 * as well as OpenAI and Anthropic if the user supplies those keys.
 * Also normalizes common environment variable naming mistakes in Vercel.
 */

export type LlmProviderName =
  | "gemini"
  | "groq"
  | "openai"
  | "anthropic"
  | "openrouter"
  | "none";

export interface DetectedLlmConfig {
  provider: LlmProviderName;
  apiKey: string;
  envVarFound: string;
}

export function detectConfiguredLlm(): DetectedLlmConfig {
  const candidates: Array<{ provider: LlmProviderName; envNames: string[] }> = [
    {
      provider: "gemini",
      envNames: [
        "GEMINI_API_KEY",
        "GOOGLE_API_KEY",
        "GOOGLE_GENERATIVE_AI_API_KEY",
        "NEXT_PUBLIC_GEMINI_API_KEY",
        "API_KEY",
      ],
    },
    {
      provider: "groq",
      envNames: ["GROQ_API_KEY", "NEXT_PUBLIC_GROQ_API_KEY"],
    },
    {
      provider: "openrouter",
      envNames: ["OPENROUTER_API_KEY"],
    },
    {
      provider: "openai",
      envNames: ["OPENAI_API_KEY", "CHATGPT_API_KEY"],
    },
    {
      provider: "anthropic",
      envNames: ["ANTHROPIC_API_KEY", "CLAUDE_API_KEY"],
    },
  ];

  for (const group of candidates) {
    for (const name of group.envNames) {
      const val = process.env[name]?.trim();
      if (val && val.length > 10) {
        // Auto-detect key prefix in case user pasted e.g. sk-proj-... or gsk_... into API_KEY
        if (val.startsWith("AIza")) {
          return { provider: "gemini", apiKey: val, envVarFound: name };
        }
        if (val.startsWith("gsk_")) {
          return { provider: "groq", apiKey: val, envVarFound: name };
        }
        if (val.startsWith("sk-or-")) {
          return { provider: "openrouter", apiKey: val, envVarFound: name };
        }
        if (val.startsWith("sk-ant-")) {
          return { provider: "anthropic", apiKey: val, envVarFound: name };
        }
        if (val.startsWith("sk-")) {
          return { provider: "openai", apiKey: val, envVarFound: name };
        }
        return { provider: group.provider, apiKey: val, envVarFound: name };
      }
    }
  }

  return { provider: "none", apiKey: "", envVarFound: "" };
}

function extractJsonObject(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) return fenced[1].trim();
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

export async function callStructuredJsonLlm<T>(
  prompt: string,
  timeoutMs = 8000
): Promise<{ data: T; provider: LlmProviderName } | null> {
  const detected = detectConfiguredLlm();
  if (detected.provider === "none") return null;

  try {
    if (detected.provider === "gemini") {
      // Try gemini-2.5-flash first, then fallback to gemini-2.0-flash if model/quota differs
      const models = ["gemini-2.5-flash", "gemini-2.0-flash"];
      for (const model of models) {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${detected.apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                responseMimeType: "application/json",
                temperature: 0.15,
              },
            }),
            signal: AbortSignal.timeout(timeoutMs),
          }
        );
        if (res.ok) {
          const json = await res.json();
          const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) {
            return {
              data: JSON.parse(extractJsonObject(text)) as T,
              provider: "gemini",
            };
          }
        }
      }
    }

    if (detected.provider === "groq") {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${detected.apiKey}`,
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          messages: [{ role: "user", content: prompt }],
          temperature: 0.15,
          response_format: { type: "json_object" },
        }),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (res.ok) {
        const json = await res.json();
        const text = json?.choices?.[0]?.message?.content;
        if (text) {
          return {
            data: JSON.parse(extractJsonObject(text)) as T,
            provider: "groq",
          };
        }
      }
    }

    if (detected.provider === "openrouter") {
      const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${detected.apiKey}`,
        },
        body: JSON.stringify({
          model: "meta-llama/llama-3.3-70b-instruct:free",
          messages: [{ role: "user", content: prompt }],
          temperature: 0.15,
        }),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (res.ok) {
        const json = await res.json();
        const text = json?.choices?.[0]?.message?.content;
        if (text) {
          return {
            data: JSON.parse(extractJsonObject(text)) as T,
            provider: "openrouter",
          };
        }
      }
    }

    if (detected.provider === "openai") {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${detected.apiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [{ role: "user", content: prompt }],
          temperature: 0.15,
          response_format: { type: "json_object" },
        }),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (res.ok) {
        const json = await res.json();
        const text = json?.choices?.[0]?.message?.content;
        if (text) {
          return {
            data: JSON.parse(extractJsonObject(text)) as T,
            provider: "openai",
          };
        }
      }
    }

    if (detected.provider === "anthropic") {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": detected.apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: "claude-3-5-haiku-latest",
          max_tokens: 1024,
          messages: [
            {
              role: "user",
              content: `${prompt}\n\nBalas HANYA dengan objek JSON valid tanpa teks tambahan.`,
            },
          ],
        }),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (res.ok) {
        const json = await res.json();
        const text = json?.content?.[0]?.text;
        if (text) {
          return {
            data: JSON.parse(extractJsonObject(text)) as T,
            provider: "anthropic",
          };
        }
      }
    }
  } catch {
    return null;
  }

  return null;
}
