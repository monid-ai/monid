import { z } from "zod";

export const inputsSchema = z.object({
  format: z.enum(["json", "csv"]).optional().describe("Raw rows as JSON (default) or CSV."),
});
