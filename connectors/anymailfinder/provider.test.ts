import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import type { Logger } from "@shared/logging";
import { directTransport, Engine } from "@monid/connector-engine";
import {
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const HERE = fromFileUrl(new URL("./", import.meta.url));

/**
 * Anymail Finder's draw per endpoint when it bills (the per-endpoint API
 * docs and pricing page, 2026-12-16; measured on a live account the same
 * day): 1 credit per verified person found, 2 per decision maker, 1 per
 * company list carrying verified addresses, 0.2 per valid or invalid
 * verdict, 2 per person found behind an address. `notBilled` is each
 * endpoint's answer that bills nothing: a miss, or verify's risky verdict.
 * Written as LITERALS on purpose (clay D7a). A new endpoint must state its
 * row here.
 */
const RATE: Record<
    string,
    {
        input: RunInput;
        usage: Record<string, unknown>;
        notBilled: string;
    }
> = {
    "anymailfinder#find-email/person": {
        input: { body: { domain: "example.com", full_name: "Jane Doe" } },
        usage: { credits: { default: 1 }, evidence: { RESULT: 1 } },
        notBilled: "synthetic-miss",
    },
    "anymailfinder#find-email/decision-maker": {
        input: {
            body: { domain: "example.com", decision_maker_category: ["ceo"] },
        },
        usage: { credits: { default: 2 }, evidence: { RESULT: 1 } },
        notBilled: "synthetic-miss",
    },
    "anymailfinder#find-email/company": {
        input: { body: { domain: "example.com" } },
        usage: { credits: { default: 1 }, evidence: { RESULT: 1 } },
        notBilled: "synthetic-miss",
    },
    "anymailfinder#verify-email": {
        input: { body: { email: "jane.doe@example.com" } },
        usage: { credits: { default: 0.2 }, evidence: { RESULT: 1 } },
        notBilled: "synthetic-risky",
    },
    "anymailfinder#reverse-email-lookup": {
        input: { body: { email: "jane.doe@example.com" } },
        usage: { credits: { default: 2 }, evidence: { RESULT: 1 } },
        notBilled: "synthetic-miss",
    },
};

/** Fixture dir: `endpoints/<id path, slashes as dashes>/fixtures/`. */
const fixtureOf = (id: string, name: string) =>
    loadFixture(
        `${HERE}endpoints/${
            id.split("#")[1].replaceAll("/", "-")
        }/fixtures/${name}.json`,
    );
const happyFixture = (id: string) => fixtureOf(id, "synthetic-happy");

/** The fixture with its one response body changed by `edit`. */
const edited = async (
    id: string,
    name: string,
    edit: (body: Record<string, unknown>) => void,
) => {
    const fixture = structuredClone(await fixtureOf(id, name));
    edit(fixture.calls[0].res.body as Record<string, unknown>);
    return fixture;
};

const ids = async (): Promise<string[]> => {
    const bundle = await testBundle();
    return Object.keys(bundle.endpoints)
        .filter((id) => id.startsWith("anymailfinder#"))
        .sort();
};

/** A host logger that records every line. */
const recordingLogger = () => {
    const logged: { level: string; message: string; fields: unknown }[] = [];
    const log = (level: string) => (message: string, fields?: unknown) => {
        logged.push({ level, message, fields });
    };
    const logger = {
        debug: log("debug"),
        info: log("info"),
        warn: log("warn"),
        error: log("error"),
        child: () => logger,
    } as unknown as Logger;
    return { logger, logged };
};

Deno.test("anymailfinder: the literal rate table covers exactly the compiled endpoints", async () => {
    const compiled = await ids();
    assertEquals(compiled.length, 5);
    assertEquals(compiled, Object.keys(RATE).sort());
});

Deno.test("anymailfinder: every endpoint's happy run settles its published draw, receipt removed", async () => {
    for (const [id, { input, usage }] of Object.entries(RATE)) {
        const fixture = await happyFixture(id);
        const result = await runEndpoint({
            unit: await testSealedUnit(id),
            input,
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, 200, id);
        assertEquals(result.isProviderError, false, id);
        assertEquals(result.usage, usage, id);
        // the receipt is Anymail Finder's to the account: gone, and every
        // other field kept
        const {
            credits_charged: _receipt,
            ...rest
        } = fixture.calls[0].res.body as Record<string, Json>;
        assertEquals(result.output, rest, id);
    }
});

Deno.test("anymailfinder: a 30-day repeat (credits_charged 0) settles free on every endpoint", async () => {
    for (const [id, { input }] of Object.entries(RATE)) {
        const result = await runEndpoint({
            unit: await testSealedUnit(id),
            input,
            mode: "replay",
            fixture: await edited(id, "synthetic-happy", (body) => {
                body.credits_charged = 0;
            }),
        });
        assertEquals(result.httpStatus, 200, id);
        assertEquals(
            result.usage,
            { credits: {}, evidence: { RESULT: 0 } },
            id,
        );
    }
});

Deno.test("anymailfinder: an answer that found nothing (or a risky verdict) bills nothing, whatever its receipt says", async () => {
    for (const [id, { input, notBilled }] of Object.entries(RATE)) {
        // as recorded, and with a receipt Anymail Finder did charge (verify
        // risky: its docs still charge 0.2) - the receipt is never the claim
        for (const charged of [undefined, 0.2, 1, 2]) {
            const result = await runEndpoint({
                unit: await testSealedUnit(id),
                input,
                mode: "replay",
                fixture: await edited(id, notBilled, (body) => {
                    if (charged !== undefined) body.credits_charged = charged;
                }),
            });
            assertEquals(result.httpStatus, 200, `${id} ${charged}`);
            assertEquals(
                result.usage,
                { credits: {}, evidence: { RESULT: 0 } },
                `${id} ${charged}`,
            );
            assertEquals(
                "credits_charged" in (result.output as Record<string, Json>),
                false,
                `${id} ${charged}`,
            );
        }
    }
});

Deno.test("anymailfinder: a found answer without a usable receipt still bills the card", async () => {
    for (const [id, { input, usage }] of Object.entries(RATE)) {
        // missing, not a number, negative: unknown, not free
        for (const receipt of ["missing", "1", -1] as const) {
            const result = await runEndpoint({
                unit: await testSealedUnit(id),
                input,
                mode: "replay",
                fixture: await edited(id, "synthetic-happy", (body) => {
                    if (receipt === "missing") delete body.credits_charged;
                    else body.credits_charged = receipt;
                }),
            });
            assertEquals(result.usage, usage, `${id} ${receipt}`);
        }
    }
});

Deno.test("anymailfinder: the account's 401 and 402 answer 503 provider_unavailable, logged, nothing of the vendor's text", async () => {
    const refusals = [
        [401, {
            error: "unauthorized",
            message: "Missing or invalid API key.",
        }],
        [402, {
            error: "upgrade_needed",
            message: "Your account does not have enough credits. Purchase " +
                "more at https://app.anymailfinder.com/purchase.",
        }],
    ] as const;
    for (const [id, { input }] of Object.entries(RATE)) {
        for (const [status, body] of refusals) {
            const fixture = structuredClone(await happyFixture(id));
            fixture.calls[0].res = { status, body };
            const { logger, logged } = recordingLogger();
            const result = await runEndpoint({
                unit: await testSealedUnit(id),
                input,
                mode: "replay",
                fixture,
                logger,
            });
            assertEquals(result.httpStatus, 503, `${id} ${status}`);
            assertEquals(result.providerHttpStatus, status, `${id} ${status}`);
            assertEquals(result.isProviderError, true, `${id} ${status}`);
            assertEquals(result.usage, { credits: {}, evidence: {} });
            const neutral =
                "The provider is temporarily unavailable. Please try again later.";
            // the WHOLE output: nothing of the vendor's answer is left
            assertEquals(result.output, {
                message: neutral,
                error_code: "provider_unavailable",
                raw: { error: "provider_unavailable", message: neutral },
            });
            const errors = logged.filter(({ level }) => level === "error");
            assertEquals(errors.length, 1, `${id} ${status}`);
            assertEquals(
                (errors[0].fields as { providerHttpStatus: number })
                    .providerHttpStatus,
                status,
            );
        }
    }
});

Deno.test("anymailfinder: every other vendor error passes through as data, zero usage, no ERROR log", async () => {
    const id = "anymailfinder#find-email/person";
    for (
        const [status, body] of [
            [400, {
                error: "bad_request",
                message: 'Please enter a valid "full_name" OR a ' +
                    '"first_name" AND "last_name".',
            }],
            [403, { error: "forbidden", message: "Forbidden." }],
            [429, { error: "too_many_requests", message: "Slow down." }],
            [500, { error: "internal_error", message: "Server error." }],
        ] as const
    ) {
        const fixture = structuredClone(await happyFixture(id));
        fixture.calls[0].res = { status, body };
        const { logger, logged } = recordingLogger();
        const result = await runEndpoint({
            unit: await testSealedUnit(id),
            input: RATE[id].input,
            mode: "replay",
            fixture,
            logger,
        });
        assertEquals(result.httpStatus, status);
        assertEquals(result.providerHttpStatus, undefined);
        assertEquals(result.usage, { credits: {}, evidence: {} });
        assertEquals(result.output, {
            message: body.message,
            error_code: body.error,
            raw: body,
        });
        assertEquals(logged.filter(({ level }) => level === "error"), []);
    }
});

Deno.test("anymailfinder: each run posts the caller's body to the vendor path with the raw key", async () => {
    for (const [id, { input }] of Object.entries(RATE)) {
        const sent: { method: string; url: string; init?: RequestInit }[] = [];
        const engine = new Engine({
            transport: directTransport({
                params: () => Promise.resolve({ apiKey: "TEST_KEY" }),
                fetch: (target, init) => {
                    sent.push({
                        method: init?.method ?? "GET",
                        url: target instanceof Request
                            ? target.url
                            : String(target),
                        init,
                    });
                    return Promise.resolve(
                        new Response(JSON.stringify({}), {
                            status: 200,
                            headers: { "content-type": "application/json" },
                        }),
                    );
                },
            }),
        });
        await (await engine.load(await testSealedUnit(id))).run(input);
        assertEquals(sent.length, 1, id);
        assertEquals(sent[0].method, "POST", id);
        assertEquals(
            sent[0].url,
            `https://api.anymailfinder.com/v5.1/${id.split("#")[1]}`,
        );
        const headers = new Headers(sent[0].init?.headers);
        assertEquals(headers.get("authorization"), "TEST_KEY", id);
        assertEquals(JSON.parse(String(sent[0].init?.body)), input.body, id);
    }
});

Deno.test("anymailfinder: fn provenance - one inject, start, consolidate and fromError shared by every endpoint", async () => {
    const bundle = await testBundle();
    const all = await ids();
    const ref = bundle.endpoints["anymailfinder#verify-email"];
    for (const id of all) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.auth.inject.$fn.key, ref.auth.inject.$fn.key, id);
        assertEquals(
            doc.lifecycle?.start?.$fn.key,
            ref.lifecycle?.start?.$fn.key,
            id,
        );
        assertEquals(doc.lifecycle?.poll, undefined, id);
        assertEquals(
            doc.output.fromError?.$fn.key,
            ref.output.fromError?.$fn.key,
            id,
        );
        assertEquals(
            doc.usage.consolidate?.$fn.key,
            ref.usage.consolidate?.$fn.key,
            id,
        );
        assertEquals(
            doc.request.url.startsWith("https://api.anymailfinder.com/v5.1/"),
            true,
            id,
        );
        assertEquals(doc.request.method, "POST", id);
        assertEquals(doc.input.toRequest, undefined, id);
        assertEquals(doc.output.fromResponse, undefined, id);
        assertEquals(doc.timeouts, { requestMs: 90_000, runMs: 90_000 }, id);
    }
    // the two finds that bill on `email_status` share one evidence fn
    assertEquals(
        bundle.endpoints["anymailfinder#find-email/person"].usage.evidence
            .$fn.key,
        bundle.endpoints["anymailfinder#find-email/decision-maker"].usage
            .evidence.$fn.key,
    );
});
