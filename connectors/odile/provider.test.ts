import { assertEquals } from "@std/assert";
import provider, { zOdileCredentials } from "./provider.ts";

// The test runner always supplies a stand-in key, so the no-key path is proven
// here, on the provider's own credential shape and inject fn.
Deno.test("odile: the API key is optional, nonempty when given, and sent as Bearer only when present", () => {
    assertEquals(zOdileCredentials.safeParse({}).success, true);
    assertEquals(
        zOdileCredentials.safeParse({ apiKey: "odl_live_x" }).success,
        true,
    );
    assertEquals(zOdileCredentials.safeParse({ apiKey: "" }).success, false);

    // utils and logger are part of the hook's type but unused by this fn
    const inject = provider.auth?.inject as unknown as (
        arg: {
            data: {
                request: Record<string, unknown>;
                params: Record<string, string>;
            };
        },
    ) => Record<string, unknown>;
    const request = {
        url: "https://api.odilelabs.com/a2a/v1/resolve",
        headers: { Accept: "application/json" },
        query: { number: ["+15613752995"] },
    };
    // no key: the request leaves unchanged, with no Authorization header
    assertEquals(inject({ data: { request, params: {} } }), request);
    // a key: Bearer, and the other headers kept
    assertEquals(
        inject({ data: { request, params: { apiKey: "odl_live_x" } } }).headers,
        {
            Accept: "application/json",
            Authorization: "Bearer odl_live_x",
        },
    );
});
