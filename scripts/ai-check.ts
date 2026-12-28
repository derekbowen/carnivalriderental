/**
 * Does the AI endpoint answer? `npm run ai:check [-- model ...]` (default: the models the site is set
 * to use). Runs the real extraction step and a structured reply against each model with a made-up
 * event, so it costs a fraction of a cent. Needs AI_GATEWAY_API_KEY, or a Vercel build, which signs in
 * by itself. Never prints a credential.
 */
import { askModel } from "../src/lib/ai/messages";
import { conciergeModel } from "../src/lib/ai/models";
import { emptyLead } from "../src/lib/concierge/defaults";
import { extractLead } from "../src/lib/concierge/extract";

async function check(name: string, run: () => Promise<string>) {
  const start = Date.now();
  try {
    console.log(`[ai-check] ok    ${name}: ${await run()} (${Date.now() - start} ms)`);
    return true;
  } catch (e) {
    console.log(`[ai-check] FAIL  ${name}: ${String((e as Error).message).slice(0, 300)}`);
    return false;
  }
}

async function main() {
  const asked = process.argv.slice(2);
  const models = [...new Set(asked.length ? asked : [conciergeModel(), process.env.LIFECYCLE_AI_MODEL].filter((m): m is string => Boolean(m)))];
  let ok = true;
  for (const model of models) {
    process.env.CONCIERGE_MODEL = model;
    ok = (await check(`${model} reads an event`, async () => {
      const { city, state, eventDate, requestedRides } = await extractLead("I need a Ferris wheel in Columbus, Ohio on June 15 2030", emptyLead);
      if (city !== "Columbus" || state !== "OH" || eventDate !== "2030-06-15") throw new Error(`misread: ${JSON.stringify({ city, state, eventDate })}`);
      return JSON.stringify({ city, state, eventDate, requestedRides });
    })) && ok;
    ok = (await check(`${model} follows a schema`, async () => {
      const reply = await askModel({
        model, maxTokens: 100, timeoutMs: 20_000, system: "Pick the ride that suits small children.", messages: [{ role: "user", content: "kiddie train or drop tower?" }],
        schema: { type: "object", additionalProperties: false, required: ["ride"], properties: { ride: { type: "string", enum: ["kiddie-train", "drop-tower"] } } },
      });
      return JSON.stringify(JSON.parse(reply));
    })) && ok;
  }
  if (!ok) process.exitCode = 1;
}
void main();
