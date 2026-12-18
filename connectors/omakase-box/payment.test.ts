import { assertEquals, assertRejects, assertStringIncludes } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { type Json, UsageModelKind } from "@shared/core";
import { directTransport, Engine } from "@monid/connector-engine";
import { loadFixture, runEndpoint, testSealedUnit } from "@shared/testing";

const fixtures = fromFileUrl(new URL("./fixtures/", import.meta.url));
const bounty = "bt-012345abcdef";

for (const role of ["poster", "solver"]) {
    for (const shape of [role, "unavailable"]) {
        Deno.test(`omakase-box payment-setup/${role} ${shape}: public GET passthrough and FREE usage`, async () => {
            const unit = await testSealedUnit(
                `omakase-box#payment-setup/${role}`,
            );
            const fixture = await loadFixture(
                `${fixtures}synthetic-payment-setup-${shape}.json`,
            );
            const result = await runEndpoint({
                unit,
                input: {},
                mode: "replay",
                fixture,
            });
            assertEquals(unit.doc.request, {
                method: "GET",
                url: `https://omakasebox.dev/api/payment-setup/${role}`,
            });
            assertEquals(unit.doc.auth.credentials.properties, {});
            assertEquals(unit.doc.meta.categories, ["jobs"]);
            assertEquals(unit.doc.usage.model.kind, UsageModelKind.FREE);
            assertEquals(result.httpStatus, fixture.calls[0].res.status);
            assertEquals(result.isProviderError, shape === "unavailable");
            assertEquals(result.usage, { credits: {}, evidence: {} });
            assertEquals(result.output, fixture.calls[0].res.body);
        });
    }

    Deno.test(`omakase-box payment-setup/${role}: optional bounty forwarded without credentials, cookies or request body`, async () => {
        const unit = await testSealedUnit(`omakase-box#payment-setup/${role}`);
        const fixture = await loadFixture(
            `${fixtures}synthetic-payment-setup-${role}.json`,
        );
        const queries: (Record<string, Json> | undefined)[] = [
            undefined,
            {},
            { bounty },
        ];
        for (const queryParams of queries) {
            let calls = 0;
            const loaded = await new Engine({
                transport: directTransport({
                    params: () => Promise.resolve({}),
                    fetch: (url, init) => {
                        calls++;
                        assertEquals(
                            String(url),
                            `https://omakasebox.dev/api/payment-setup/${role}` +
                                (queryParams && "bounty" in queryParams
                                    ? `?bounty=${bounty}`
                                    : ""),
                        );
                        assertEquals(init?.method, "GET");
                        assertEquals(init?.body, undefined);
                        const headers = new Headers(init?.headers);
                        for (
                            const header of [
                                "authorization",
                                "cookie",
                                "origin",
                            ]
                        ) assertEquals(headers.has(header), false);
                        return Promise.resolve(
                            Response.json(fixture.calls[0].res.body),
                        );
                    },
                }),
            }).load(unit);
            const result = await loaded.run(
                queryParams === undefined ? {} : { queryParams },
            );
            assertEquals(calls, 1);
            assertEquals(result.output, fixture.calls[0].res.body);
        }
    });

    Deno.test(`omakase-box payment-setup/${role}: malformed bounty and unknown query fields rejected before transport`, async () => {
        const unit = await testSealedUnit(`omakase-box#payment-setup/${role}`);
        for (
            const queryParams of [
                { bounty: "" },
                { bounty: "../private" },
                { bounty: "bt-012345ABCDEf" },
                { bounty: "bt-012345abcde" },
                { bounty: "bt-012345abcdef0" },
                { bounty: "012345abcdef" },
                { bounty: null },
                { bounty: 123 },
                { bounty: [bounty] },
                { unknown: bounty },
            ] as Record<string, Json>[]
        ) {
            await assertRejects(
                () =>
                    runEndpoint({
                        unit,
                        input: { queryParams },
                        mode: "replay",
                    }),
                Error,
                "INVALID_INPUT",
            );
        }
    });
}

for (const shape of ["ready", "blocked", "solver-not-ready"]) {
    Deno.test(`omakase-box detail ${shape}: pay_on_merge reasons and owed_now pass through unchanged`, async () => {
        const unit = await testSealedUnit("omakase-box#bounties/{id}");
        const fixture = await loadFixture(
            `${fixtures}synthetic-detail-payment-${shape}.json`,
        );
        const result = await runEndpoint({
            unit,
            input: { pathParams: { id: bounty } },
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, 200);
        assertEquals(result.isProviderError, false);
        assertEquals(result.output, fixture.calls[0].res.body);
        assertEquals(result.usage, { credits: {}, evidence: {} });
        const output = result.output as {
            bounty: {
                pay_on_merge: {
                    will_pay: boolean;
                    automatic_charge_off: boolean;
                    rail_choice: { fallback: boolean; choice_url: string };
                    reasons: string[];
                };
                owed_now: Json;
            };
        };
        assertEquals(output.bounty.pay_on_merge.will_pay, shape === "ready");
        assertEquals(
            output.bounty.pay_on_merge.reasons.length > 0,
            shape !== "ready",
        );
        assertEquals(output.bounty.owed_now === null, shape === "blocked");
        assertEquals(
            output.bounty.pay_on_merge.automatic_charge_off,
            shape === "solver-not-ready",
        );
        assertEquals(output.bounty.pay_on_merge.rail_choice.fallback, false);
        assertStringIncludes(
            output.bounty.pay_on_merge.rail_choice.choice_url,
            "/setup/payment-rail/",
        );
        assertEquals(
            JSON.stringify(output).includes("Stripe is preferred when ready"),
            false,
        );
        if (shape === "solver-not-ready") {
            assertStringIncludes(
                output.bounty.pay_on_merge.reasons.join(" "),
                "connected and ready by merge time",
            );
        }
    });
}

Deno.test("omakase-box payment descriptions: human setup, exact GitHub commands and eligibility facts", async () => {
    for (
        const endpoint of [
            "bounties",
            "bounties/{id}",
            "bounties/import",
            "bounties/prepare",
            "payment-setup/poster",
            "payment-setup/solver",
        ]
    ) {
        const unit = await testSealedUnit(`omakase-box#${endpoint}`);
        const description = unit.doc.meta.description ?? "";
        for (
            const instruction of [
                "Call payment-setup/poster",
                "as the initial approval instead of the plain approve_with line",
                "paying human open a returned setup link once",
                "GitHub sign-in",
                "Stripe card or PayPal Vault",
                "omakase approve <id> $<amount> on merge",
                "omakase pay <id> $<amount> to @<solver-login>",
                "omakase paid <id> $<amount> to @<solver-login>",
                "poster's GitHub account",
                "not provider verification",
                "Call payment-setup/solver",
                "connect Stripe or PayPal payouts",
                "pay_on_merge.configured, will_pay, provider and reasons",
                "owed_now",
                "GitHub comments can authorize or trigger charges",
                "choose a default rail",
                "ready by merge time",
                "pay_on_merge.automatic_charge_off",
                "Fallback is off unless explicitly enabled",
                "a via override never falls back",
                "Never append via to paid",
                "a repository switch never authorizes an import",
                "Connecting payouts later never triggers that old charge",
                "fresh omakase pay comment",
                "origin agent means pay-now, not pay on merge",
                "Settled bounties leave discovery",
                "No stated reward guarantees",
            ]
        ) assertStringIncludes(description, instruction);
        assertEquals(
            description.includes("this connector does not initiate payment"),
            false,
        );
        assertEquals(
            description.includes("Stripe is preferred when ready"),
            false,
        );
        assertEquals(
            description.includes("plain approval requires the switch"),
            false,
        );
    }
});
