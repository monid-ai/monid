import { assert, assertEquals } from "@std/assert";
import { testBundle } from "@shared/testing";
import { answer, FREE, run } from "./test-support.ts";

const ENDPOINTS = [
    "kookabox#create-box",
    "kookabox#delete-box",
    "kookabox#get-box",
    "kookabox#list-images",
    "kookabox#read-file",
    "kookabox#read-program",
    "kookabox#run-command",
    "kookabox#start-program",
    "kookabox#write-file",
];

Deno.test("kookabox: nine free endpoints share the provider's auth and errors", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints).filter((id) =>
        id.startsWith("kookabox#")
    );
    assertEquals(ids.sort(), ENDPOINTS);
    const first = bundle.endpoints[ids[0]];
    for (const id of ids) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.usage.model.kind, "FREE", id);
        assertEquals(doc.auth.inject.$fn.key, first.auth.inject.$fn.key);
        assertEquals(
            doc.output.fromError?.$fn.key,
            first.output.fromError?.$fn.key,
        );
    }
    // one digest hides the account's owner, on both answers that name it
    assertEquals(
        bundle.endpoints["kookabox#create-box"].output.fromResponse?.$fn.key,
        bundle.endpoints["kookabox#get-box"].output.fromResponse?.$fn.key,
    );
});

Deno.test("kookabox: refusals keep the account's facts to themselves", async () => {
    const refusals: [number, string, string][] = [
        [401, "unauthorized", "provider_unavailable"],
        [402, "top_up_required", "provider_unavailable"],
        [402, "card_required", "provider_unavailable"],
        [403, "account_limit", "at_capacity"],
        [409, "machine_full", "at_capacity"],
        [429, "rate_limited", "rate_limited"],
    ];
    for (const [status, code, expected] of refusals) {
        const result = await run(
            "create-box",
            { body: {} },
            answer("POST", "/boxes", status, {
                error: { code, message: "SECRET account fact" },
            }),
            [],
        );
        assertEquals(result.httpStatus, status);
        assertEquals(result.isProviderError, true);
        assertEquals(result.usage, FREE);
        assertEquals(result.resources?.provisions ?? [], []);
        assertEquals((result.output as { error: string }).error, expected);
        assert(!JSON.stringify(result.output).includes("SECRET"));
    }
});

Deno.test("kookabox: an answer that isn't KookaBox's own is still an error", async () => {
    const result = await run(
        "create-box",
        { body: {} },
        answer("POST", "/boxes", 502, "<html>"),
        [],
    );
    assertEquals((result.output as { error: string }).error, "provider_error");
});
