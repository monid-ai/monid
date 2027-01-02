import { defineEndpoint, type Json } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";
import { zShowPathParams } from "./schema/inputs.ts";

/** GET /v1/shows/{slug} — one show and its episodes. */
export default defineEndpoint({
    meta: {
        displayName: "Get Podcast Show",
        summary: "One show with its hosts, links, topics and episodes, " +
            "newest first.",
        description: "Returns one podcast show with its hosts, about text, " +
            "category, topics, official links and episodes, newest first. " +
            "The show's link and each episode's link and cite line are " +
            "ready to quote. The show is data.shows[0] and its episodes " +
            "are data.episodes. Takes a show already on Noise (find it with " +
            "noise#v1/shows/lookup). For one episode's notes and " +
            "guests use noise#v1/episodes/{id}; for its transcript " +
            "noise#v1/transcripts/episodes/{id}.",
        notes: [
            "slug goes in pathParams. An unknown show answers 404 " +
            "show.not_found.",
            "Every episode comes back in one answer; there is no paging. A " +
            "show with hundreds of episodes answers with several hundred " +
            "KB (a daily news show: about 700 KB). To find moments in a " +
            "show use noise#v1/transcripts/search with show.",
        ],
    },
    request: { method: "GET", path: "/v1/shows/{slug}" },
    input: { schema: { pathParams: zShowPathParams, queryParams: zNoQuery } },
    output: {
        /** Noise answers in its web app's state shape (the spec's World
         *  schema). A public read needs the show and its episodes; the
         *  rest of that state is the app's, not podcast data, and so are
         *  the per-listener fields on a show (topFans) and an episode
         *  (ratings, favoriteIds, shoutoutIds, used, suggested). Noise, the
         *  submitter, does not mean to publish those here (design D3): keep
         *  the envelope, the show and its episodes, minus those fields.
         *  ratingAvg and ratingCount stay. */
        fromResponse: ({ data, utils }) => {
            const world = utils.json.optionalGet(data.output, "$.data") ?? {};
            const shows = utils.json.optionalGet(world, "$.shows");
            const episodes = utils.json.optionalGet(world, "$.episodes");
            const without = (rows: Json, keys: string[]): Json =>
                Array.isArray(rows)
                    ? rows.map((row) =>
                        row !== null && typeof row === "object" &&
                            !Array.isArray(row)
                            ? Object.fromEntries(
                                Object.entries(row).filter(([key]) =>
                                    !keys.includes(key)
                                ),
                            )
                            : row
                    )
                    : rows;
            return {
                ...utils.json.pick(data.output, [
                    "$.success",
                    "$.message",
                    "$.error",
                ]),
                data: {
                    ...(shows === undefined
                        ? {}
                        : { shows: without(shows, ["topFans"]) }),
                    ...(episodes === undefined ? {} : {
                        episodes: without(episodes, [
                            "ratings",
                            "favoriteIds",
                            "shoutoutIds",
                            "used",
                            "suggested",
                        ]),
                    }),
                },
            };
        },
    },
});
