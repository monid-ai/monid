import { defineEndpoint } from "@shared/core";
import { z } from "zod";
import { zLinkedinProfileQueryParams } from "./schema/inputs.ts";

/** GET /linkedin/profile — LinkedIn Public Profile. */
export default defineEndpoint({
    meta: {
        displayName: "LinkedIn Public Profile",
        summary:
            "Get a public LinkedIn profile: name, headline location, about, experience, education and followers.",
        description:
            "Get the public data of a LinkedIn member profile from its URL or numeric member ID: name, photo, location, about text, follower and connection counts, experience, education, articles, activity, similar profiles, skills and publications where the member shows them. Only what LinkedIn shows without logging in is returned, so private members and hidden sections come back empty. Suited to research on public figures and company leadership. Do not use it to collect data on private individuals. For companies use scrappa#linkedin/company.",
        docsUrl: "https://scrappa.co/docs/linkedin-api/linkedin_profile",
        categories: ["linkedin", "people-enrichment"],
        notes: [
            "Pass `url` (a `https://www.linkedin.com/in/<handle>` URL) or `profile_id` (the numeric member id), not both: the vendor refuses a call with both or with neither.",
            "Public data only: no email addresses or phone numbers are returned. `use_cache` and `maximum_cache_age` (seconds) allow a cached copy.",
        ],
    },
    request: { method: "GET", path: "/linkedin/profile" },
    input: {
        schema: {
            queryParams: z.union([
                zLinkedinProfileQueryParams.omit({ profile_id: true }).required(
                    { url: true },
                ),
                zLinkedinProfileQueryParams.omit({ url: true }).required({
                    profile_id: true,
                }),
            ]).describe("Provide a url or a profile_id."),
        },
    },
});
