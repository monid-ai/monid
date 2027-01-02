import { z } from "zod";

export const inputsSchema = z.object({
  caster: z.string().min(1).optional().describe("Caster name to grade. Provide caster or id."),
  id: z.number().int().positive().optional().describe("Single frozen row id, e.g. 24. Provide caster or id."),
});
