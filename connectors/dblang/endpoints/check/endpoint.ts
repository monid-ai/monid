import { defineEndpoint } from "@monid/core";
import { z } from "zod";
import { inputsSchema } from "./schema/inputs.ts";

export default defineEndpoint({
  endpoint: "check",
  name: "Check a grade",
  description:
    "Grade a caster (or one row by id): returns CHECKED with n, mean Brier S, K=0.25-S, UNPROVEN when n<20, and raw rows — or NO DEAL when there are no raw rows to recount. B=(p-o)^2, o=1 landed / o=0 missed. $0.05/call.",
  inputs: inputsSchema,
  outputs: z.looseObject({
    status: z.string(),
    n: z.number().optional(),
    S: z.number().nullable().optional(),
    K: z.number().nullable().optional(),
    unproven: z.boolean().optional(),
  }),
  request: {
    method: "POST",
    path: "/api/check",
    body: { caster: "{caster}", id: "{id}" },
  },
  pricing: { kind: "PER_CALL", amount: 0.05 },
});
