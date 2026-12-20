import {
    type InputToRequestFn,
    preset,
    Unit,
    UsageModelKind,
} from "@shared/core";
import { z } from "zod";

export const bindModel = preset(
    "qufas.bindModel",
    (model: string, chat: boolean): InputToRequestFn => ({ data, utils }) => {
        let body = data.input.body ?? {};
        if (
            chat && typeof body === "object" &&
            !Array.isArray(body) && "max_completion_tokens" in body
        ) {
            const { max_completion_tokens, ...rest } = body;
            body = { ...rest, max_tokens: max_completion_tokens };
        }
        if (
            !chat && typeof body === "object" && !Array.isArray(body) &&
            "resolution" in body && typeof body.resolution === "string"
        ) {
            body = { ...body, resolution: body.resolution.toUpperCase() };
        }
        return {
            body: utils.json.merge(
                body,
                !chat ? { model } : utils.json.optionalGet(
                        data.input.body ?? {},
                        "$.stream",
                    ) ===
                        true
                    ? {
                        model,
                        stream: true,
                        stream_options: { include_usage: true },
                    }
                    : { model, stream: false },
            ),
        };
    },
);

export function line(unit: Unit, amount: number, label: string) {
    return {
        kind: UsageModelKind.PER_UNIT,
        unit,
        label,
        consumes: { credit: "default", amount },
    } as const;
}

export const prompt = z.string().regex(/\S/);
// Inputs are read by Qufas and must use the default HTTPS port.
// Delivered URLs may include any valid explicit port.
const host =
    /^https:\/\/(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z][a-zA-Z0-9-]{0,62}/;
const tail = /(?:[/?][^\s\\#]*)?$/;
const port =
    /(?::(?:[1-9]\d{0,3}|[1-5]\d{4}|6[0-4]\d{3}|65[0-4]\d{2}|655[0-2]\d|6553[0-5]))?/;
export const sourceUrl = z.string().regex(
    new RegExp(host.source + "(?::443)?" + tail.source),
);
export const mediaUrl = z.string().regex(
    new RegExp(host.source + port.source + tail.source),
);
export const flashImage = z.union([
    sourceUrl.max(8192),
    z.string().regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/),
]);
export const mediaReceipt = {
    id: z.string().min(1),
    status: z.literal("completed"),
    model: z.string().min(1),
    cost_usd: z.union([z.number(), z.string()]).optional(),
    usage: z.looseObject({}),
};

export const imageSource = z.union([
    sourceUrl,
    z.string().regex(
        /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+=*$/,
    ),
]);
export const audioSource = z.union([
    sourceUrl,
    z.string().regex(
        /^data:audio\/(mp3|mpeg|wav|m4a);base64,[A-Za-z0-9+/]+=*$/,
    ),
]);
