import { z } from "zod";
import { handle } from "../../../schema/inputs.ts";
export const query = z.strictObject({ handle: handle });
