import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    loadEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "scrapely#lists";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test(`${ID} job succeeded: parks RUNNING, polls to completed, settles on the job meter`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            body: { handle: "theodormarcu", type: "followers", max_users: 3 },
        },
        mode: "replay",
        fixture: await loadFixture(`${chains}list-succeeded.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // users_count 3 (the whole job) x $0.00001, agreeing with list.charged_usd
    assertEquals(result.usage, {
        credits: { default: 0.00003 },
        evidence: { RESULT: 3 },
    });
    const output = result.output as {
        list: { id: string; status: string; charged_usd: number };
        users: unknown[];
        next_after_id: number | null;
    };
    // the first page of users rides beside the job, which carries the id
    // the free readers need
    assertEquals(output.list.status, "completed");
    assertEquals(output.list.id, "2636962f-518f-4e7d-ae9b-e62725999ec5");
    assertEquals(output.users.length, 2);
    assertEquals(output.next_after_id, null);
});

Deno.test(`${ID} job failed with nobody scraped: synthesized error, free`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            body: { handle: "zzqxnohandle99", type: "followers", max_users: 1 },
        },
        mode: "replay",
        fixture: await loadFixture(`${chains}list-failed.json`),
    });
    assertEquals(result.httpStatus, 500);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as { message: string }).message,
        "handle_not_found",
    );
});

Deno.test(`${ID} job stopped after charging: settles as a 200 with the users`, async () => {
    const base = await loadFixture(`${chains}list-succeeded.json`);
    const fixture = structuredClone(base);
    const stopped = fixture.calls[2].res.body as {
        list: Record<string, unknown>;
    };
    stopped.list.status = "stopped";
    stopped.list.stop_reason = "insufficient_balance";
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            body: { handle: "theodormarcu", type: "followers", max_users: 3 },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.evidence, { RESULT: 3 });
});

Deno.test(`${ID} estimate: max_users is the exact ceiling, any type`, async () => {
    const unit = await testSealedUnit(ID);
    for (const type of ["followers", "following", "verified_followers"]) {
        assertEquals(
            await estimateEndpoint(unit, {
                body: { handle: "paulg", type, max_users: 5000 },
            }),
            { credits: { default: 0.05 }, evidence: { RESULT: 5000 } },
        );
    }
});

Deno.test(`${ID}: an unbounded scrape is refused before the wire`, async () => {
    const unit = await testSealedUnit(ID);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: { body: { handle: "paulg" } },
                mode: "replay",
                fixture: {
                    name: "none",
                    description: "unused",
                    calls: [],
                } as never,
            }),
        Error,
        "INVALID_INPUT",
    );
});

Deno.test(`${ID} stop: no cancel route, so a running job is UNRESOLVED and a finished one settles`, async () => {
    const base = await loadFixture(`${chains}list-succeeded.json`);
    const input = {
        body: { handle: "theodormarcu", type: "followers", max_users: 3 },
    };
    const unit = await testSealedUnit(ID);
    // still pending at stop: the job keeps charging upstream
    {
        const loaded = await loadEndpoint({
            unit,
            input,
            mode: "replay",
            fixture: { ...base, calls: [base.calls[0], base.calls[1]] },
        });
        const started = await loaded.start(input);
        assert(started.kind === "RUNNING");
        const stopped = await loaded.stop(input, started.state);
        assertEquals(stopped.kind, "UNRESOLVED");
    }
    // finished by the time of the stop: settled and billed like a poll
    {
        const loaded = await loadEndpoint({
            unit,
            input,
            mode: "replay",
            fixture: { ...base, calls: [base.calls[0], base.calls[2]] },
        });
        const started = await loaded.start(input);
        assert(started.kind === "RUNNING");
        const stopped = await loaded.stop(input, started.state);
        assert(stopped.kind === "COMPLETED");
        assertEquals(stopped.usage, {
            credits: { default: 0.00003 },
            evidence: { RESULT: 3 },
        });
    }
});
