import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zAudioQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Audio",
        summary:
            "Every audio file a web page declares, such as podcast enclosures.",
        description:
            "Every audio file a public page declares: <audio> and <source> " +
            "files, og:audio, and direct audio-file links such as podcast " +
            "enclosures and download buttons, each tagged by source.",
        docsUrl: "https://miromiro.app/api/docs/audio",
        categories: ["web-extraction"],
        notes: [
            "Reads the initial HTML: audio mounted by a JavaScript player at runtime needs render=true.",
        ],
    },
    request: { method: "GET", path: "/audio" },
    input: { schema: { queryParams: zAudioQueryParams } },
    usage: {
        /** 1 credit per page, +5 when render=true runs a browser —
         *  https://miromiro.app/api/pricing (2026-12-11). */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            label: "credits",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: ({ data }) => ({
            counts: {
                CREDIT: 1 + (data.input.queryParams.render === true ? 5 : 0),
            },
        }),
    },
});
