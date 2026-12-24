import { defineEndpoint } from "@monid/core";
import { z } from "zod";
import { inputsSchema } from "./schema/inputs.ts";

export default defineEndpoint({
  endpoint: "recount",
  name: "Recount raw rows",
  description:
    "All raw frozen/settled rows, append-only, so anyone can recount the grade themselves. JSON by default, ?format=csv for CSV. Included (no extra charge).",
  inputs: inputsSchema,
  outputs: z.looseObject({
    status: z.string(),
    count: z.number().optional(),
    rows: z.array(z.unknown()).optional(),
  }),
  request: {
    method: "GET",
    path: "/api/recount",
    query: { format: "{format}" },
  },
  pricing: { kind: "PER_CALL", amount: 0 },
});
