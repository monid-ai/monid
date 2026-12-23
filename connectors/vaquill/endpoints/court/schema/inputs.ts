import { z } from "zod";
import { zCourtInclude } from "../../../schema/case-law.ts";

export const zInput = z.object({ include: zCourtInclude }).strict();
