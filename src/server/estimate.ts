"use server";

import { z } from "zod";

export type Estimate = { name: string; kcal: number; proteinG: number; carbsG: number; fatG: number; note: string };
type Result = { ok: true; estimate: Estimate } | { ok: false; error: string };

const reply = z.object({
  name: z.string().max(120),
  kcal: z.coerce.number().min(0).max(10000),
  protein_g: z.coerce.number().min(0).max(1000),
  carbs_g: z.coerce.number().min(0).max(1000),
  fat_g: z.coerce.number().min(0).max(1000),
  confidence_note: z.string().max(300).default(""),
});

const PROMPT = `You are a nutrition estimator. Look at this photo of a meal and estimate the TOTAL nutrition for everything on the plate, using typical Indian home-cooked or restaurant portion sizes when the food looks Indian. Judge portion size from the plate, bowls and cutlery.
Reply with ONLY one JSON object, no prose, no code fences:
{"name": "short dish description", "kcal": number, "protein_g": number, "carbs_g": number, "fat_g": number, "confidence_note": "one short sentence on what you assumed"}
If the photo does not contain food, reply with {"name":"","kcal":0,"protein_g":0,"carbs_g":0,"fat_g":0,"confidence_note":"No food found in the photo"}.`;

/** Sends a meal photo to Claude and returns a calorie and macro estimate. Nothing is saved here. */
export async function estimateMeal(form: FormData): Promise<Result> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return { ok: false, error: "Add ANTHROPIC_API_KEY to .env.local to estimate from photos." };
  const parsed = z
    .instanceof(File)
    .refine((f) => ["image/webp", "image/jpeg", "image/png"].includes(f.type), "Not an image")
    .refine((f) => f.size <= 3_000_000, "Image is too large")
    .safeParse(form.get("photo"));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]!.message };
  const file = parsed.data;
  try {
    const res = await fetch(`${process.env.ANTHROPIC_BASE_URL || "https://api.anthropic.com"}/v1/messages`, {
      method: "POST",
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5",
        max_tokens: 400,
        messages: [{
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: file.type, data: Buffer.from(await file.arrayBuffer()).toString("base64") } },
            { type: "text", text: PROMPT },
          ],
        }],
      }),
      signal: AbortSignal.timeout(45_000),
    });
    if (!res.ok) {
      console.error("Anthropic API", res.status, await res.text());
      return { ok: false, error: res.status === 401 ? "The Anthropic API key was rejected." : "Couldn't estimate that photo. Enter it by hand." };
    }
    const body = (await res.json()) as { content?: { type: string; text?: string }[] };
    const text = body.content?.find((c) => c.type === "text")?.text ?? "";
    const json = text.match(/\{[\s\S]*\}/)?.[0];
    const out = reply.safeParse(json ? JSON.parse(json) : null);
    if (!out.success) return { ok: false, error: "Couldn't read the estimate. Enter it by hand." };
    const d = out.data;
    if (d.kcal === 0 && !d.name) return { ok: false, error: d.confidence_note || "No food found in the photo." };
    return {
      ok: true,
      estimate: { name: d.name, kcal: Math.round(d.kcal), proteinG: Math.round(d.protein_g * 10) / 10, carbsG: Math.round(d.carbs_g * 10) / 10, fatG: Math.round(d.fat_g * 10) / 10, note: d.confidence_note },
    };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Couldn't reach the estimator. Enter it by hand." };
  }
}
