import { defineEndpoint } from "@monid/core";
import { z } from "zod";
import { inputsSchema } from "./schema/inputs.ts";

export default defineEndpoint({
  endpoint: "freeze",
  name: "Freeze a call",
  description:
    "Freeze an agent's stated chance p before the result exists. Six fields or plain refusal: asset, direction, p, settle window, resolver (never the caster), base rate at freeze. Returns 201 FROZEN with id and frozen_at, or 400 REFUSED with reason/missing. $0.02/call.",
  inputs: inputsSchema,
  outputs: z.looseObject({
    status: z.string(),
    id: z.number().optional(),
    frozen_at: z.string().optional(),
  }),
  request: {
    method: "POST",
    path: "/api/freeze",
    body: {
      caster: "{caster}",
      asset: "{asset}",
      direction: "{direction}",
      claim: "{claim}",
      p: "{p}",
      settle_window: "{settle_window}",
      resolver: "{resolver}",
      base_rate: "{base_rate}",
    },
  },
  pricing: { kind: "PER_CALL", amount: 0.02 },
});
