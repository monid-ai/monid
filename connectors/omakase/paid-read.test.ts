import { assertEquals, assertRejects } from "@std/assert";
import type { RunInput } from "@shared/core";
import { directTransport, Engine } from "@monid/connector-engine";
import { testSealedUnit } from "@shared/testing";

/** Every paid read is charged, a retry included, so a paid run whose answer
 *  was lost must end as a result. A thrown transport failure is `retriable`,
 *  which invites the host to send the read again. */
const PAID: Record<string, RunInput> = {
    "omakase#companies/enrich": { queryParams: { id: "0000000000000001" } },
    "omakase#companies/emails": {
        queryParams: { id: "0000000000000001", limit: 5 },
    },
};
const SEARCH = "omakase#companies/search";

const run = async (
    id: string,
    input: RunInput,
    answer: () => Promise<Response>,
    apiKey = "test-key",
) => {
    const sent: Request[] = [];
    const loaded = await new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey }),
            fetch: (url, init) => {
                sent.push(new Request(url, init));
                return answer();
            },
        }),
    }).load(await testSealedUnit(id));
    return { sent, result: loaded.run(input) };
};

const LOST: Record<string, () => Promise<Response>> = {
    "no answer": () => Promise.reject(new TypeError("fetch failed")),
    "cut while the body arrives": () =>
        Promise.resolve(
            new Response(
                new ReadableStream({
                    start(controller) {
                        controller.enqueue(new TextEncoder().encode("{"));
                        controller.error(new TypeError("connection reset"));
                    },
                }),
            ),
        ),
    "a truncated body passed off as complete": () =>
        Promise.resolve(new Response('{"company":')),
};

for (const [id, input] of Object.entries(PAID)) {
    for (const [name, answer] of Object.entries(LOST)) {
        Deno.test(`${id} lost answer (${name}): one request, then a result, never a retriable error`, async () => {
            const { sent, result } = await run(id, input, answer);
            const settled = await result;
            assertEquals(sent.length, 1);
            assertEquals(settled.httpStatus, 502);
            assertEquals(settled.isProviderError, true);
            assertEquals(settled.usage, { credits: {}, evidence: {} });
            assertEquals(
                (settled.output as { error_code: string }).error_code,
                "incomplete_answer",
            );
        });
    }

    Deno.test(`${id}: Omakase's own errors pass through with their status`, async () => {
        for (const status of [429, 500]) {
            const { result } = await run(id, input, () =>
                Promise.resolve(
                    Response.json(
                        { error: { code: "synthetic_code", message: "No." } },
                        { status },
                    ),
                ));
            const settled = await result;
            assertEquals(settled.httpStatus, status);
            assertEquals(settled.output, {
                message: "No.",
                error_code: "synthetic_code",
                raw: { error: { code: "synthetic_code", message: "No." } },
            });
        }
    });

    Deno.test(`${id}: a missing key is still thrown, not reported as a lost answer`, async () => {
        const { sent, result } = await run(id, input, LOST["no answer"], "");
        await assertRejects(() => result, Error, "MISSING_CREDENTIAL");
        assertEquals(sent.length, 0);
    });
}

Deno.test(`${SEARCH} no answer: stays a retriable error, because a search is free`, async () => {
    const { result } = await run(
        SEARCH,
        { queryParams: { prefecture: "13" } },
        LOST["no answer"],
    );
    const error = await assertRejects(() => result, Error, "EXECUTION_FAILED");
    assertEquals((error as Error & { retriable: boolean }).retriable, true);
});

Deno.test("omakase: every request closes its connection, search included, so no paid read rides a reused one", async () => {
    const inputs = { ...PAID, [SEARCH]: { queryParams: { prefecture: "13" } } };
    for (const [id, input] of Object.entries(inputs)) {
        const headers: (string | null)[] = [];
        const loaded = await new Engine({
            transport: directTransport({
                params: () => Promise.resolve({ apiKey: "test-key" }),
                fetch: (_url, init) => {
                    headers.push(new Headers(init?.headers).get("connection"));
                    return Promise.resolve(Response.json({ credits_used: 0 }));
                },
            }),
        }).load(await testSealedUnit(id));
        await loaded.run(input);
        assertEquals(headers, ["close"], id);
    }
});
