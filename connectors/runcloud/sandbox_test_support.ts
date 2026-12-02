import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, OwnedResource } from "@shared/core";
import { Engine, type PreparedRequest } from "@monid/connector-engine";
import {
    fixtureReader,
    loadEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

/**
 * What the runcloud sandbox tests share: the fixture loader, the owned
 * row the recorded chains belong to, a capturing transport for wire
 * assertions (replay matches method + url only), and the live sandbox
 * wrapper that always destroys what it creates.
 */

const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));
export const fixture = (name: string) => loadFixture(`${FIXTURES}${name}.json`);

/** The sandbox every recorded chain (2026-11-30) talks to. */
export const RECORDED_ID = "sbx_2c0d14b0f75a75ca0608";
export const OWNED: OwnedResource[] = [{
    resource: "runcloud/sandbox",
    externalId: RECORDED_ID,
    data: { image: "runcloud/agent-base", milliCpu: 125, memMb: 128 },
}, {
    resource: "runcloud/sandbox",
    externalId: "sbx_1",
    data: {},
}];

/** Pooled-account and placement fields no workspace may see. */
export const HIDDEN = ["org_id", "host_id", "placement_class", "fleet_group"];

/** An engine whose transport records each request and answers `body`. */
export function capture(status: number, body: Json) {
    const sent: PreparedRequest[] = [];
    const engine = new Engine({
        transport: {
            execute: (req) => {
                sent.push(req);
                return Promise.resolve({
                    status,
                    body: JSON.stringify(body),
                    headers: {},
                });
            },
        },
        resources: fixtureReader(OWNED),
    });
    return { engine, sent };
}

/** One answer of a scripted transport: a response, or a call lost in
 *  transit (`"lost"`). */
export type Answer = { status: number; body: Json } | "lost";

/** An engine whose transport records each request and answers `answers`
 *  in order (more calls than answers fail the test). Sleeps are instant. */
export function scripted(
    answers: Answer[],
    owned: OwnedResource[] = OWNED,
) {
    const sent: PreparedRequest[] = [];
    // a call past the script ends the run at its next sleep, so a fn that
    // swallows the failed call and polls on cannot spin for the whole runMs
    let exhausted = false;
    const engine = new Engine({
        transport: {
            execute: (req) => {
                sent.push(req);
                const next = answers.shift();
                if (next === undefined) {
                    exhausted = true;
                    return Promise.reject(
                        new Error(`unexpected call ${req.method} ${req.url}`),
                    );
                }
                if (next === "lost") {
                    return Promise.reject(new TypeError("connection lost"));
                }
                return Promise.resolve({
                    status: next.status,
                    body: typeof next.body === "string"
                        ? next.body
                        : JSON.stringify(next.body),
                    headers: {},
                });
            },
        },
        sleep: () =>
            exhausted
                ? Promise.reject(new Error("the scripted answers ran out"))
                : Promise.resolve(),
        resources: fixtureReader(owned),
    });
    return { engine, sent };
}

/** The live tag: every sandbox a live test creates carries it, so a
 *  list by tag proves none is left. */
export const LIVE_TAG = { "monid-connector-test": "live" };

/** Create the smallest sandbox for 5 minutes, run `fn` with its owned
 *  row, and destroy it whatever `fn` does. The create runs its phases here
 *  under a known run id, so when anything fails before a sandbox is owned,
 *  the create's own stop destroys what that run id's tag finds. */
export async function withLiveSandbox(
    fn: (sandboxId: string, owned: OwnedResource[]) => Promise<void>,
): Promise<void> {
    const unit = await testSealedUnit("runcloud#create-sandbox");
    const input = { body: { timeoutSeconds: 300, tags: LIVE_TAG } };
    const create = await loadEndpoint({ unit, input, mode: "live" });
    const run = { runId: "monid-live-" + crypto.randomUUID() };
    let owned: OwnedResource[] = [];
    try {
        let tick = await create.start(input, run);
        while (tick.kind === "RUNNING") {
            const { pollAfterMs, state } = tick;
            await new Promise((done) => setTimeout(done, pollAfterMs));
            tick = await create.poll(input, state, run);
        }
        assertEquals(tick.httpStatus, 201, JSON.stringify(tick.output));
        owned = tick.resources?.provisions ?? [];
    } finally {
        if (owned.length === 0) {
            const now = new Date().toISOString();
            await create.stop(input, {
                timing: {
                    startedAt: now,
                    startRequestMs: 0,
                    attempts: 0,
                    pollMsTotal: 0,
                    deadlineAt: now,
                },
            }, run);
        }
    }
    const sandboxId = owned[0].externalId;
    try {
        await fn(sandboxId, owned);
    } finally {
        const destroyed = await runEndpoint({
            unit: await testSealedUnit("runcloud#destroy-sandbox"),
            input: { pathParams: { sandboxId } },
            mode: "live",
            resources: owned,
        });
        assertEquals(destroyed.isProviderError, false);
    }
}
