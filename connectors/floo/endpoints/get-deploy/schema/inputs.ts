import { z } from "zod";

/** GET /apps/{app_id}/deploys/{deploy_id} path params — the vendor
 *  mirror (https://getfloo.com/blog/what-an-agent-can-do-on-floo-end-to-end,
 *  read 2026-12-08). */
export const zGetDeployPathParams = z.object({
    app_id: z.string().min(1).describe(
        "Floo app id (from Floo's create_app / list_apps flow).",
    ),
    deploy_id: z.string().min(1).describe(
        "Deploy id returned by create-deploy.",
    ),
}).strict();

/** Floo documents a `wait` query parameter on this call (the deploy
 *  waits server-side, up to 25 s per get_deploy call through the MCP
 *  server). Its wire type is not stated in the public docs, so it is
 *  mirrored as an optional free-form string and passed through as
 *  given, rather than guessing a boolean or a seconds count. */
export const zGetDeployQueryParams = z.object({
    wait: z.string().min(1).describe(
        "Ask the server to wait for the deploy to settle before " +
            "answering; pass Floo's documented wait value verbatim.",
    ).optional(),
}).strict();
