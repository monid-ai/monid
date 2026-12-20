import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { OwnedResource, RunInput, SealedUnit } from "@shared/core";
import {
    credentialFieldsOf,
    directTransport,
    Engine,
    type RunCompleted,
} from "@monid/connector-engine";
import {
    type Fixture,
    fixtureReader,
    loadFixture,
    replayFetch,
} from "@shared/testing";

/**
 * Shared test data for the ticketdesk endpoint suites. Chains are
 * SYNTHETIC, shaped from the Ticketdesk API source. Ownership is the
 * fixture's story: `OWNED` seeds the reader with inbox 7 (agent 11);
 * inbox 8 and its tickets exist upstream on the shared account but
 * belong to someone else.
 */

const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));
export const fixture = (name: string) => loadFixture(`${FIXTURES}${name}.json`);

export const OWNED: OwnedResource[] = [{
    resource: "ticketdesk/inbox",
    externalId: "7",
    data: {
        email: "acme-support@e.ticketdesk.ai",
        name: "Acme Support",
        externalRefs: { agent: "11" },
    },
    syncedAt: "2026-12-20T00:00:00.000Z",
}];

export const TICKET = { inbox_id: "7", ticket_id: "42" };

/** The uniform ownership denial every ticket-scoped endpoint answers. */
export const notFound = (ticketId: string) => ({
    code: "ticket_not_found",
    message: "Ticket " + ticketId + " not found",
});

/** Live runs (`liveSkip("ticketdesk")` plus these): an inbox and a ticket
 *  in it that the operator's key can read. Read-only suites only. */
export const LIVE_INBOX_ID = Deno.env.get("TICKETDESK_E2E_INBOX_ID");
export const LIVE_TICKET_ID = Deno.env.get("TICKETDESK_E2E_TICKET_ID");
export const liveOwned = (inboxId: string): OwnedResource[] => [{
    resource: "ticketdesk/inbox",
    externalId: inboxId,
    data: { email: "live@e.ticketdesk.ai", name: "Live" },
}];

/**
 * `runEndpoint` in replay mode, plus two things it cannot do:
 *   - it fails unless EVERY recorded call was made (`replayFetch` rejects
 *     extra calls but not missing ones), so a skipped cleanup call fails;
 *   - `throwAt` makes the calls at those chain positions throw like a
 *     dropped connection, which a fixture cannot express.
 * Same wiring as `loadEndpoint`: compiled unit, test key, fixture reader.
 */
export async function replayAll(opts: {
    unit: SealedUnit;
    input: RunInput;
    fixture: Fixture;
    resources?: OwnedResource[];
    throwAt?: number[];
}): Promise<RunCompleted> {
    const throwAt = new Set(opts.throwAt ?? []);
    const requestUrl = opts.unit.doc.request.url;
    const bind = (url: string) =>
        url.replace("{{request.url}}", requestUrl).replace(
            "{{request.origin}}",
            new URL(requestUrl).origin,
        );
    const served: Fixture = {
        ...opts.fixture,
        calls: opts.fixture.calls.filter((_, i) => !throwAt.has(i)),
    };
    const replay = replayFetch(served, {
        "request.url": requestUrl,
        "request.origin": new URL(requestUrl).origin,
    });
    let position = 0;
    const fetchFn: typeof fetch = (input, init) => {
        const at = position++;
        if (throwAt.has(at)) {
            const call = opts.fixture.calls[at];
            assertEquals(
                `${init?.method ?? "GET"} ${String(input)}`,
                `${call.req.method} ${bind(call.req.url)}`,
                `throwing call ${at}`,
            );
            return Promise.reject(new TypeError("connection reset"));
        }
        return replay(input, init);
    };
    const params = Object.fromEntries(
        credentialFieldsOf(opts.unit.doc.auth.credentials).map((f) => [
            f,
            "test-key",
        ]),
    );
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve(params),
            fetch: fetchFn,
        }),
        sleep: () => Promise.resolve(),
        resources: fixtureReader(opts.resources ?? []),
        scopeKey: "test-scope",
    });
    const loaded = await engine.load(opts.unit);
    try {
        return await loaded.run(opts.input);
    } finally {
        assertEquals(
            position,
            opts.fixture.calls.length,
            `${opts.fixture.name}: every recorded call must be made`,
        );
    }
}
