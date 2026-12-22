import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { directTransport, Engine } from "@monid/connector-engine";
import type { Json } from "@shared/core";
import { loadFixture, replayFetch, testSealedUnit } from "@shared/testing";

const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));

/** The work and personal presets are one factory: both are read here. */
Deno.test("reversecontact email presets: the shared upstream path gets the pinned emailType, and the receipt settles the run", async () => {
    for (
        const [id, fixture, emailType, credits] of [
            [
                "reversecontact#v2/contact/email/personal",
                "synthetic-contact-email-personal-found",
                "personal",
                5,
            ],
            [
                "reversecontact#v2/contact/email/work",
                "synthetic-contact-email-found",
                "professional",
                3,
            ],
        ] as const
    ) {
        const unit = await testSealedUnit(id);
        const requestUrl = unit.doc.request.url;
        assertEquals(new URL(requestUrl).pathname, "/v2/contact/email", id);
        const replay = replayFetch(
            await loadFixture(`${FIXTURES}${fixture}.json`),
            {
                "request.url": requestUrl,
                "request.origin": new URL(requestUrl).origin,
            },
        );
        const bodies: Json[] = [];
        const loaded = await new Engine({
            transport: directTransport({
                params: () => Promise.resolve({ apiKey: "test-key" }),
                fetch: (input, init) => {
                    if (init?.method === "POST") {
                        bodies.push(JSON.parse(String(init.body)));
                    }
                    return replay(input, init);
                },
            }),
            sleep: () => Promise.resolve(),
        }).load(unit);
        const url = "https://www.linkedin.com/in/janedoe";
        const result = await loaded.run({ body: { url } });
        assertEquals(bodies, [{ url, emailType }], id);
        assertEquals(result.httpStatus, 200, id);
        assertEquals(result.usage, {
            credits: { default: credits },
            evidence: { CREDIT: credits },
        }, id);
    }
});
