import { z } from "zod";

/** No AEGIS endpoint takes query parameters. Declared so a stray parameter is
 *  INVALID_INPUT: the engine validates only the input locations a doc
 *  declares and forwards the rest (channel3 precedent). */
export const zNoQuery = z.object({}).strict();
