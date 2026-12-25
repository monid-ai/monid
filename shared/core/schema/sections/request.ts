import { z } from "zod";
import { zHttpMethod } from "../common/http.ts";
import { requestBodyPlanIssues, zRequestBodyPlan } from "../common/media.ts";

/**
 * Request section, two scopes of ONE shape family (leaf-wise fallback):
 *   - Provider side (`zRequestDefaults`): `{baseUrl?, headers?}` — the
 *     defaultable leaves. Strictness prevents method/path at provider level.
 *   - Endpoint side (`zEndpointRequest`): adds the endpoint-identifying
 *     `method` + `path` (required) and may override `baseUrl`.
 * Compiler resolution: url = (endpoint.baseUrl ?? provider.request.baseUrl)
 * + path — neither present → compile error naming the endpoint. Headers
 * merge key-wise (endpoint key wins — each header key is a leaf).
 *
 * `body` is ENDPOINT-ONLY: a wire encoding is a fact about THIS call's body
 * (which fields are file sources), not a provider-wide default.
 */
export const zRequestDefaults = z.strictObject({
    baseUrl: z.url().optional(),
    /** Static extra headers. */
    headers: z.record(z.string(), z.string()).optional(),
});
export type RequestDefaults = z.infer<typeof zRequestDefaults>;

export const zEndpointRequest = z.strictObject({
    ...zRequestDefaults.shape,
    method: zHttpMethod,
    /** Wire path, e.g. "/search"; may contain {pathParam} placeholders. */
    path: z.string().regex(/^\//, "path must start with /"),
    /** The WIRE ENCODING of input.body (design add-media-transports D49).
     *  ABSENT ⇒ `application/json`, the pre-media behaviour. */
    body: zRequestBodyPlan.optional(),
}).superRefine((request, ctx) => {
    if (!request.body) return;
    for (const issue of requestBodyPlanIssues(request.body)) {
        ctx.addIssue({ code: "custom", ...issue });
    }
});
export type EndpointRequest = z.infer<typeof zEndpointRequest>;
