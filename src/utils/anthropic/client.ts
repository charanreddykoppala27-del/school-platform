import Anthropic from "@anthropic-ai/sdk";

// Server-only — this reads ANTHROPIC_API_KEY (no NEXT_PUBLIC_ prefix), so it
// must never be imported from a "use client" component or Client Component.
export function createClient() {
  return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
}
