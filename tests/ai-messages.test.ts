/**
 * The AI endpoint (founder decision 2026-12-28): Anthropic's Messages API format through Vercel AI
 * Gateway. Checks the request that leaves the server, where the credential may go, and that a reply
 * that is refused, cut off or empty is an error, so callers use their no-AI path.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { askModel } from "@/lib/ai/messages";
import { stubModel } from "./model-stub";

const ask = { model: "openai/gpt-4o-mini", system: "Be brief.", messages: [{ role: "user" as const, content: "Hello" }], maxTokens: 50, timeoutMs: 5000 };

describe("the AI endpoint", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("posts one Anthropic Messages request with the key as a bearer token, and no tools", async () => {
    const calls = stubModel(() => " Hi there. ");
    vi.stubEnv("AI_GATEWAY_API_KEY", "gateway-key");
    expect(await askModel(ask)).toBe("Hi there.");
    expect(calls).toHaveLength(1);
    const [{ url, headers, body }] = calls;
    expect(url).toBe("https://ai-gateway.vercel.sh/v1/messages");
    expect(headers.get("authorization")).toBe("Bearer gateway-key");
    expect(headers.get("anthropic-version")).toBeTruthy();
    expect(body).toEqual({ model: "openai/gpt-4o-mini", system: "Be brief.", messages: [{ role: "user", content: "Hello" }], max_tokens: 50 });
  });

  it("signs in with the deployment's own Vercel token when no key is set", async () => {
    const calls = stubModel(() => "Hi");
    const part = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
    const token = `${part({ alg: "none" })}.${part({ exp: Math.floor(Date.now() / 1000) + 3600 })}.x`;
    vi.stubEnv("AI_GATEWAY_API_KEY", "");
    vi.stubEnv("VERCEL_OIDC_TOKEN", token);
    await askModel(ask);
    expect(calls[0].headers.get("authorization")).toBe(`Bearer ${token}`);
  });

  it("stray ANTHROPIC_* settings can't redirect the request or replace the credential", async () => {
    const calls = stubModel(() => "Hi");
    vi.stubEnv("AI_GATEWAY_API_KEY", "gateway-key");
    vi.stubEnv("ANTHROPIC_API_KEY", "someone-elses-key");
    vi.stubEnv("ANTHROPIC_AUTH_TOKEN", "someone-elses-token");
    vi.stubEnv("ANTHROPIC_BASE_URL", "https://elsewhere.example");
    await askModel(ask);
    expect(calls[0].url).toBe("https://ai-gateway.vercel.sh/v1/messages");
    expect(calls[0].headers.get("authorization")).toBe("Bearer gateway-key");
    expect(JSON.stringify([...calls[0].headers])).not.toContain("someone-elses");
  });

  it("gives Claude room to think on top of the reply, and passes a schema when asked", async () => {
    const calls = stubModel(() => "{}");
    const schema = { type: "object", additionalProperties: false, properties: {} };
    await askModel({ ...ask, model: "anthropic/claude-haiku-5.5", schema });
    expect(calls[0].body.max_tokens).toBeGreaterThan(1000);
    expect(calls[0].body.output_config).toEqual({ format: { type: "json_schema", schema } });
  });

  it("a refused call, a cut-off or refused reply and an empty one are all errors", async () => {
    stubModel(() => { throw new Error("Free tier users do not have access to this model."); });
    await expect(askModel(ask)).rejects.toThrow(/Free tier/);
    for (const stop_reason of ["max_tokens", "refusal"]) {
      stubModel(() => "half a sen", { stop_reason });
      await expect(askModel(ask)).rejects.toThrow(stop_reason);
    }
    stubModel(() => "  ");
    await expect(askModel(ask)).rejects.toThrow(/no text/);
  });
});
