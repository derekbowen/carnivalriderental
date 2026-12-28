/**
 * The one place the site talks to an AI model: Anthropic's Messages API format (POST /v1/messages)
 * through Vercel AI Gateway, with the official Anthropic SDK (founder decision 2026-12-28). The same
 * endpoint serves every gateway model, so CONCIERGE_MODEL may name a Claude or another provider's.
 *
 * Sign-in is a bearer token: AI_GATEWAY_API_KEY when set, else the deployment's own Vercel OIDC token.
 * Both are passed explicitly, so a stray ANTHROPIC_* variable can neither replace them nor move the
 * request to another host. Models get text only, never tools. Every failure throws: callers have a no-AI path.
 */
import Anthropic from "@anthropic-ai/sdk";
import { getVercelOidcToken } from "@vercel/oidc";

export const MESSAGES_BASE_URL = "https://ai-gateway.vercel.sh";

/** Claude thinks before it answers and that counts toward max_tokens, so it gets room on top of the reply. */
const THINKING_ROOM = 4000;

export interface AskInput {
  model: string;
  system: string;
  messages: { role: "user" | "assistant"; content: string }[];
  /** Longest reply, in tokens. */
  maxTokens: number;
  /** For the whole call, retries included. */
  timeoutMs: number;
  maxRetries?: number;
  /** JSON Schema the reply must follow. The reply is still text: parse and validate it. */
  schema?: Record<string, unknown>;
}

/** The model's reply as text. Throws when the call fails, or the reply is refused, cut off or empty. */
export async function askModel({ model, system, messages, maxTokens, timeoutMs, maxRetries, schema }: AskInput): Promise<string> {
  const signal = AbortSignal.timeout(timeoutMs);
  const client = new Anthropic({ baseURL: MESSAGES_BASE_URL, apiKey: process.env.AI_GATEWAY_API_KEY || (await getVercelOidcToken()) });
  const reply = await client.messages.create(
    {
      model,
      system,
      messages,
      max_tokens: maxTokens + (model.startsWith("anthropic/") ? THINKING_ROOM : 0),
      ...(schema ? { output_config: { format: { type: "json_schema" as const, schema } } } : {}),
    },
    { signal, ...(maxRetries === undefined ? {} : { maxRetries }) },
  );
  if (reply.stop_reason && reply.stop_reason !== "end_turn" && reply.stop_reason !== "stop_sequence") throw new Error(`${model} stopped early: ${reply.stop_reason}`);
  const text = reply.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
  if (!text) throw new Error(`${model} returned no text`);
  return text;
}
