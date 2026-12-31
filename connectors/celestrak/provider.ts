import { defineProvider, presets } from "@shared/core";

/**
 * CelesTrak Satellite Tracker (Quetzal Labs AWS deployment) — queries
 * CelesTrak GP/OMM orbital elements and propagates real-time satellite
 * positions, observer look angles, overhead passes, and ground tracks
 * using SGP4/SDP4.
 */
export default defineProvider({
    name: "celestrak",
    meta: {
        displayName: "CelesTrak Satellite Tracker",
        summary:
            "CelesTrak GP orbital catalog search and real-time SGP4 satellite tracking, look angles, ground tracks, and pass predictions.",
        description: "Query CelesTrak General Perturbations (GP / OMM) " +
            "satellite orbital catalogs by NORAD ID, name, COSPAR ID, or " +
            "constellation group, and compute real-time or timestamped SGP4 " +
            "positions, observer look angles, overhead pass predictions, and " +
            "ground tracks. Hosted by Quetzal Labs on AWS Lambda with a " +
            "2-hour CelesTrak cache.",
        homepageUrl: "https://celestrak.org",
        docsUrl:
            "https://hvn7uwtmrfnkbrr3eauxlityju0qjlzq.lambda-url.ap-northeast-1.on.aws/health",
        categories: ["satellite-tracking"],
    },
    auth: { inject: presets.auth.header("X-API-Key") },
    request: {
        baseUrl:
            "https://hvn7uwtmrfnkbrr3eauxlityju0qjlzq.lambda-url.ap-northeast-1.on.aws",
    },
    timeouts: { requestMs: 30_000, runMs: 30_000 },
});
