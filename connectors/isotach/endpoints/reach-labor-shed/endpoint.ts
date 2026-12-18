import { defineEndpoint } from "@shared/core";
import { zReachLaborShedBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Drive-Time Labor Shed",
        summary:
            "Estimate civilian labor force, jobs, and demographics within a 5\u201390 minute drive.",
        description:
            "Sum census-tract workforce and demographic metrics within a 5 to 90 minute drive time of a US address or `'lat,lon'` coordinate: civilian labor force, population, employed/unemployed counts, unemployment rate, prime-age population, households, educational attainment, median household income, home values, manufacturing workers, and total jobs. Reports whether `mode` used road routing (`driving`) or straight-line rings (`estimate: true`).",
        docsUrl: "https://docs.isotach.ai/reference/reach",
        categories: ["geospatial", "maps"],
    },
    request: { method: "POST", path: "/v1/reach/labor-shed" },
    input: {
        schema: {
            body: zReachLaborShedBody,
        },
    },
});
