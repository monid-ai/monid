import { z } from "zod";

export const inputsSchema = z.object({
  caster: z.string().min(1).describe("Agent/person making the call. Never the resolver."),
  asset: z.string().min(1).describe("What the call is about."),
  direction: z.string().min(1).describe("Direction, e.g. YES/Over or NO/Under."),
  claim: z.string().min(1).describe("The claim being frozen, in plain words."),
  p: z.number().min(0).max(1).describe("Raw stated chance, 0..1, frozen before the result."),
  settle_window: z.string().min(1).describe("When/how the claim settles, e.g. 2027-01-23."),
  resolver: z.string().min(1).describe("Named person/public source who settles. Never the caster."),
  base_rate: z.number().min(0).max(1).describe("Base rate at freeze: what was already known before the caster spoke."),
});
