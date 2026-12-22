import { assert, assertEquals } from "@std/assert";
import { assertInputAccepted, testSealedUnit } from "@shared/testing";
import endpoint from "./endpoint.ts";

Deno.test("unitcostlab#v1/recipes/local-storefront-reputation accepts the published sample and uses its own rate", async () => {
    const unit = await testSealedUnit(
        "unitcostlab#v1/recipes/local-storefront-reputation",
    );
    await assertInputAccepted({
        unit,
        input: {
            body: {
                "place_id": "ChIJaXQRs6lZwokRY6EFpJnhNNE",
                "business_name": "Empire State Building",
                "official_url": "https://www.esbnyc.com/visit",
                "target_date": "2027-01-01",
                "country_code": "US",
            },
        },
        mode: "replay",
    });
    const rate = endpoint.usage?.model;
    assert(rate && "consumes" in rate);
    assertEquals(rate.consumes, { credit: "default", amount: 0.15 });
});
