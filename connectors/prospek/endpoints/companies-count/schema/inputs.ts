import { z } from "zod";
import { zFilterShape } from "../../../schema/filter.ts";

/** `POST /companies/count` body — vendor mirror (D25). */
export const zCountBody = z.strictObject({ ...zFilterShape });
