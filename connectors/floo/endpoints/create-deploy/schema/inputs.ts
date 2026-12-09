import { z } from "zod";

/** POST /apps/{app_id}/deploys path params — the vendor mirror
 *  (https://getfloo.com/blog/what-an-agent-can-do-on-floo-end-to-end,
 *  read 2026-12-08). */
export const zCreateDeployPathParams = z.object({
    app_id: z.string().min(1).describe(
        "Floo app id (from Floo's create_app / list_apps flow).",
    ),
}).strict();

/** A deploy submit takes no documented body fields: the app's configured
 *  source (its GitHub branch or Floo-hosted code) is what deploys.
 *  Declared strict and empty so a stray field is refused before the
 *  wire instead of being silently forwarded. */
export const zCreateDeployBody = z.object({}).strict();
