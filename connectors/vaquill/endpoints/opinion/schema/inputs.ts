import { z } from "zod";
import { zOpinionFormat } from "../../../schema/case-law.ts";

export const zInput = z.object({ format: zOpinionFormat }).strict();
