/**
 * Stands in for the AI endpoint (src/lib/ai/messages.ts) at the network edge, so a test sees exactly
 * what leaves the server. `reply` returns the model's text, or throws to have the call refused the way
 * AI Gateway refuses it. Any other outgoing request fails the test's call.
 */
import { vi } from "vitest";

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface ModelCall {
  url: string;
  headers: Headers;
  body: Record<string, any>;
}

export function stubModel(reply: (body: Record<string, any>) => string, extra: Record<string, unknown> = {}): ModelCall[] {
  process.env.AI_GATEWAY_API_KEY ||= "test-gateway-key";
  const calls: ModelCall[] = [];
  vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (!url.startsWith("https://ai-gateway.vercel.sh/")) throw new Error(`unexpected request to ${url}`);
    const call = { url, headers: new Headers(init?.headers), body: JSON.parse(String(init?.body)) };
    calls.push(call);
    try {
      const text = reply(call.body);
      return Response.json({ id: "msg_test", type: "message", role: "assistant", model: call.body.model, content: [{ type: "text", text }], stop_reason: "end_turn", stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 }, ...extra });
    } catch (e) {
      return Response.json({ error: { type: "forbidden", message: (e as Error).message } }, { status: 403 });
    }
  });
  return calls;
}

/** The chat makes two calls a turn: reading the event details, then the reply. */
export const isExtraction = (body: Record<string, any>) => String(body.system).startsWith("Extract event planning");
