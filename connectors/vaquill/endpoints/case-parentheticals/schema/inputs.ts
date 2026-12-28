import { z } from "zod";
import { zLimit, zOffset } from "../../../schema/case-law.ts";

export const zInput = z.object({ limit: zLimit, offset: zOffset }).strict();
