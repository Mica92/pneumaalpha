/**
 * Plans invitation for people on the free tier: shown after every second interaction.
 * It is an invitation, never a limit: closing it lets the person keep using Kionas.
 * Client-safe; the rules are tested in billing.test.ts.
 */
import type { PlanKey } from "./plans";

export const PROMPT_EVERY = 2;
export const INTERACTION_EVENT = "kionas:interaction";
const STORAGE_KEY = "kionas.free-interactions";

/** Only people without any plan and without institutional access are invited. */
export function isFreeTier(state: { plans: readonly string[]; institutional: boolean } | null | undefined): boolean {
  return Boolean(state) && state!.plans.length === 0 && !state!.institutional;
}

/** Counts one more interaction and says whether the invitation is due (2nd, 4th, 6th…). */
export function countInteraction(previous: number): { count: number; prompt: boolean } {
  const count = (Number.isFinite(previous) && previous > 0 ? Math.floor(previous) : 0) + 1;
  return { count, prompt: count % PROMPT_EVERY === 0 };
}

export const PROMPT_TABS: { id: "individual" | "teaching"; plans: PlanKey[] }[] = [
  { id: "individual", plans: ["explora", "profundiza", "integral"] },
  { id: "teaching", plans: ["docente", "docente_plus", "familia", "familia_plus"] },
];
export const RECOMMENDED_PLAN: PlanKey = "integral";

export function readInteractionCount(): number {
  try {
    return Number(window.localStorage.getItem(STORAGE_KEY) ?? "0") || 0;
  } catch {
    return 0;
  }
}

export function writeInteractionCount(count: number): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(count));
  } catch {
    /* storage unavailable: the count lasts for this visit only */
  }
}

/** Call after a completed interaction: a chat reply, a comparison, a map connection, a guide opened. */
export function recordInteraction(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(INTERACTION_EVENT));
}
