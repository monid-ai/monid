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
 * verdict, 2 per person found behind an address. `notBilled` lists each
 * endpoint's answers that bill nothing: a miss, a risky person find, or
 * verify's risky verdict.
 * Written as LITERALS on purpose (clay D7a). A new endpoint must state its
 * row here.
 */
const RATE: Record<
    string,
    {
        input: RunInput;
        usage: {
            credits: Record<string, number>;
            evidence: Record<string, number>;
        };
        notBilled: string[];
    }
> = {
    "anymailfinder#find-email/person": {
        input: { body: { domain: "example.com", full_name: "Jane Doe" } },
        usage: { credits: { default: 1 }, evidence: { RESULT: 1 } },
        notBilled: ["synthetic-miss", "synthetic-risky"],
    },
    "anymailfinder#find-email/decision-maker": {
        input: {
            body: { domain: "example.com", decision_maker_category: ["ceo"] },
        },
        usage: { credits: { default: 2 }, evidence: { RESULT: 1 } },
        notBilled: ["synthetic-miss"],
    },
    "anymailfinder#find-email/company": {
        input: { body: { domain: "example.com" } },
        usage: { credits: { default: 1 }, evidence: { RESULT: 1 } },
        notBilled: ["synthetic-miss"],
    },
    "anymailfinder#verify-email": {
        input: { body: { email: "jane.doe@example.com" } },
        usage: { credits: { default: 0.2 }, evidence: { RESULT: 1 } },
        notBilled: ["synthetic-risky"],
    },
    "anymailfinder#reverse-email-lookup": {
        input: { body: { email: "jane.doe@example.com" } },
        usage: { credits: { default: 2 }, evidence: { RESULT: 1 } },
        notBilled: ["synthetic-miss"],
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
        const { logger, logged } = recordingLogger();
        const result = await runEndpoint({
            unit: await testSealedUnit(id),
            input,
            mode: "replay",
            fixture,
            logger,
        });
        assertEquals(result.httpStatus, 200, id);
        assertEquals(result.isProviderError, false, id);
        // the receipt is claimed and equals the card: no mismatch, no warning
        assertEquals(result.usage, usage, id);
        assertEquals(logged.filter(({ level }) => level === "warn"), [], id);
        // the receipt is Anymail Finder's to the account: gone, and every
        // other field kept
        const {
            credits_charged: _receipt,
            ...rest
        } = fixture.calls[0].res.body as Record<string, Json>;
        assertEquals(result.output, rest, id);
    }
});

Deno.test("anymailfinder: a billed answer settles its receipt; one off the card keeps the card as the cross-check and warns", async () => {
    const billed = [
        ...Object.keys(RATE).map((id) => [id, "synthetic-happy"]),
        ["anymailfinder#verify-email", "synthetic-invalid"],
    ];
    for (const [id, name] of billed) {
        const { logger, logged } = recordingLogger();
        const result = await runEndpoint({
            unit: await testSealedUnit(id),
            input: RATE[id].input,
            mode: "replay",
            fixture: await edited(id, name, (body) => {
                body.credits_charged = 3;
            }),
            logger,
        });
        const card = RATE[id].usage.credits;
        assertEquals(result.usage, {
            credits: { default: 3 },
            evidence: { RESULT: 1 },
            mismatch: { derived: card },
        }, `${id} ${name}`);
        assertEquals(logged.filter(({ level }) => level === "warn"), [{
            level: "warn",
            message: "usage mismatch",
            fields: { endpoint: id, reported: { default: 3 }, derived: card },
        }], `${id} ${name}`);
        assertEquals(
            "credits_charged" in (result.output as Record<string, Json>),
            false,
            `${id} ${name}`,
        );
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

Deno.test("anymailfinder: an answer that found nothing (or a risky one) bills nothing, whatever its receipt says", async () => {
    for (const [id, { input, notBilled }] of Object.entries(RATE)) {
        // as recorded, and with a receipt Anymail Finder did charge (verify
        // risky: its docs still charge 0.2) - only a billed answer's receipt
        // is the claim
        for (const name of notBilled) {
            for (const charged of [undefined, 0.2, 1, 2]) {
                const label = `${id} ${name} ${charged}`;
                const result = await runEndpoint({
                    unit: await testSealedUnit(id),
                    input,
                    mode: "replay",
                    fixture: await edited(id, name, (body) => {
                        if (charged !== undefined) {
                            body.credits_charged = charged;
                        }
                    }),
                });
                assertEquals(result.httpStatus, 200, label);
                assertEquals(
                    result.usage,
                    { credits: {}, evidence: { RESULT: 0 } },
                    label,
                );
                assertEquals(
                    "credits_charged" in
                        (result.output as Record<string, Json>),
                    false,
                    label,
                );
            }
        }
    }
});

Deno.test("anymailfinder: a company answer is judged by its valid_emails alone", async () => {
    const id = "anymailfinder#find-email/company";
    // `email_status` says valid, the verified list is empty: no claim
    const result = await runEndpoint({
        unit: await testSealedUnit(id),
        input: RATE[id].input,
        mode: "replay",
        fixture: await edited(id, "synthetic-happy", (body) => {
            body.valid_emails = [];
        }),
    });
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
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

Deno.test("anymailfinder: the finds and verify wait 180 s (run 190 s) and say a slow lookup can take 3 minutes; reverse lookup keeps the provider's 90 s", async () => {
    const bundle = await testBundle();
    const slow = "Most lookups answer in seconds; a slow mail server can " +
        "take up to 3 minutes.";
    for (const id of await ids()) {
        const doc = bundle.endpoints[id];
        const says = (doc.meta.description ?? "").includes(slow);
        if (id === "anymailfinder#reverse-email-lookup") {
            assertEquals(doc.timeouts, { requestMs: 90_000, runMs: 90_000 });
            assertEquals(says, false);
        } else {
            assertEquals(
                doc.timeouts,
                { requestMs: 180_000, runMs: 190_000 },
                id,
            );
            assertEquals(says, true, id);
        }
    }
});

Deno.test("anymailfinder: fn provenance - one inject, start and fromError shared by every endpoint, one consolidate by all but verify", async () => {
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
            doc.request.url.startsWith("https://api.anymailfinder.com/v5.1/"),
            true,
            id,
        );
        assertEquals(doc.request.method, "POST", id);
        assertEquals(doc.input.toRequest, undefined, id);
        assertEquals(doc.output.fromResponse, undefined, id);
    }
    // verify claims its own billed verdicts (`valid`, `invalid`); every
    // other endpoint runs the provider's consolidate
    const provider = bundle.endpoints["anymailfinder#find-email/person"].usage
        .consolidate?.$fn.key;
    for (const id of all.filter((id) => id !== "anymailfinder#verify-email")) {
        assertEquals(
            bundle.endpoints[id].usage.consolidate?.$fn.key,
            provider,
            id,
        );
    }
    assertEquals(typeof ref.usage.consolidate?.$fn.key, "string");
    assertEquals(ref.usage.consolidate?.$fn.key === provider, false);
    // the two finds that bill on `email_status` share one evidence fn
    assertEquals(
        bundle.endpoints["anymailfinder#find-email/person"].usage.evidence
            .$fn.key,
        bundle.endpoints["anymailfinder#find-email/decision-maker"].usage
            .evidence.$fn.key,
    );
});
