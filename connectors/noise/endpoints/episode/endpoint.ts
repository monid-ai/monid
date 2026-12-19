import { defineEndpoint, type Json } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";
import { zEpisodePathParams } from "./schema/inputs.ts";

/** GET /v1/episodes/{id} — one episode inside its show. */
export default defineEndpoint({
    meta: {
        displayName: "Get Podcast Episode",
        summary: "One episode with its show notes, guests, chapters, " +
            "audio and page link.",
        description: "Returns one podcast episode inside its show: title, " +
            "release date, duration, guests, show notes, chapters, audio " +
            "address, page link and cite line. Same shape as " +
            "noise#v1/shows/{slug}: the show is data.shows[0] and the " +
            "episode data.episodes[0]. Does not include what was said: for " +
            "the transcript, summary and quotes use " +
            "noise#v1/transcripts/episodes/{id}.",
        notes: [
            "id goes in pathParams. An unknown episode answers 404 " +
            "episode.not_found.",
        ],
    },
    request: { method: "GET", path: "/v1/episodes/{id}" },
    input: {
        schema: { pathParams: zEpisodePathParams, queryParams: zNoQuery },
    },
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
