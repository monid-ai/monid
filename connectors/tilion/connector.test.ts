import { assertEquals } from "@std/assert";
import { testBundle } from "@shared/testing";

/**
 * THE tilion suite: the shape of phase 1 as compiled. 26 endpoints list
 * (28 built: viewport and files-upload are defined but disabled, see their
 * folders), one
 * resource, one category, one auth fn, one error digest. Profiles, saved
 * logins and recordings-list are OUT of phase 1: under Monid's one shared
 * Tilion key they are account-wide, so one workspace could read or load
 * another's signed-in state.
 */
const EXPECTED_ENDPOINTS = [
    "tilion#agent/solve-press-and-hold",
    "tilion#extract",
    "tilion#regions",
    "tilion#session",
    "tilion#session/{session_id}",
    "tilion#session/{session_id}/act",
    "tilion#session/{session_id}/connect",
    "tilion#session/{session_id}/context",
    "tilion#session/{session_id}/context/restore",
    "tilion#session/{session_id}/downloads",
    "tilion#session/{session_id}/downloads/{name}",
    "tilion#session/{session_id}/elements",
    "tilion#session/{session_id}/files",
    "tilion#session/{session_id}/files/fetch",
    "tilion#session/{session_id}/navigate",
    "tilion#session/{session_id}/recording/{action}",
    "tilion#session/{session_id}/request",
    "tilion#session/{session_id}/rotate-ip",
    "tilion#session/{session_id}/screenshot",
    "tilion#session/{session_id}/status",
    "tilion#session/{session_id}/tabs",
    "tilion#session/{session_id}/tabs/open",
    "tilion#session/{session_id}/tabs/{tab_id}",
    "tilion#session/{session_id}/view-token",
    "tilion#sessions",
    "tilion#solve",
];

const tilionIds = async (): Promise<string[]> => {
    const bundle = await testBundle();
    return Object.keys(bundle.endpoints)
        .filter((id) => id.startsWith("tilion#"))
        .sort();
};

Deno.test("tilion: phase 1 compiles to exactly the 26 listed endpoints and the one resource", async () => {
    const bundle = await testBundle();
    assertEquals(await tilionIds(), EXPECTED_ENDPOINTS);
    assertEquals(
        Object.keys(bundle.resources ?? {}).filter((id) =>
            id.startsWith("tilion/")
        ),
        ["tilion/browser-session"],
    );
});

Deno.test("tilion: every endpoint is browser-automation, shares the one bearer inject and the one error digest", async () => {
    const bundle = await testBundle();
    const ids = await tilionIds();
    const first = bundle.endpoints[ids[0]];
    for (const id of ids) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.meta.categories, ["browser-automation"], id);
        assertEquals(doc.auth.inject.$fn.key, first.auth.inject.$fn.key, id);
        assertEquals(
            doc.output.fromError?.$fn.key,
            first.output.fromError?.$fn.key,
            id,
        );
        assertEquals(
            doc.request.url.startsWith("https://back.tilion.dev/v1/"),
            true,
            id,
        );
    }
});

Deno.test("tilion: every session route is bound to the browser-session resource", async () => {
    const bundle = await testBundle();
    const unbound = (await tilionIds()).filter((id) => {
        const doc = bundle.endpoints[id];
        const touchesSession = id.includes("{session_id}") ||
            id === "tilion#extract" || id === "tilion#solve" ||
            id === "tilion#agent/solve-press-and-hold";
        return touchesSession && doc.resources === undefined;
    });
    assertEquals(unbound, []);
    // the two anchors
    assertEquals(
        bundle.endpoints["tilion#session"].resources?.provisions?.length,
        1,
    );
    assertEquals(
        bundle.endpoints["tilion#session/{session_id}"].resources?.releases
            ?.length,
        1,
    );
});

Deno.test("tilion: every endpoint is FREE (only browser seconds and egress bill, in Tilion credits, through the resource)", async () => {
    const bundle = await testBundle();
    const priced = (await tilionIds()).filter((id) =>
        bundle.endpoints[id].usage.model.kind !== "FREE"
    );
    assertEquals(priced, []);
    const card = bundle.resources?.["tilion/browser-session"].usage;
    // the card is in Tilion credits (1 credit = $0.002)
    assertEquals(card?.period, {
        unit: "WEEK",
        count: 1,
        anchor: "CREATION_TIME",
    });
    // per second, 15 credits ($0.03) per hour: Tilion bills browser time
    // per second with no minimum (Monid's drill, 2026-12-10)
    assertEquals(card?.lines["browser-time"], {
        price: {
            unit: "SECOND",
            every: 3600,
            consumes: { credit: "default", amount: 15 },
        },
    });
    assertEquals(card?.lines["egress-premium"], {
        price: {
            unit: "CREDIT",
            every: 1024,
            consumes: { credit: "default", amount: 2500 },
        },
    });
    assertEquals(card?.lines["egress-datacenter"], {
        price: {
            unit: "CREDIT",
            every: 1024,
            consumes: { credit: "default", amount: 50 },
        },
    });
});
