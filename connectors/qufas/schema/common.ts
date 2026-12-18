import {
    type InputToRequestFn,
    preset,
    Unit,
    UsageModelKind,
} from "@shared/core";
import { z } from "zod";

export const bindModel = preset(
    "qufas.bindModel",
    (model: string, chat: boolean): InputToRequestFn => ({ data, utils }) => ({
        body: utils.json.merge(
            data.input.body ?? {},
            !chat
                ? { model }
                : utils.json.optionalGet(data.input.body ?? {}, "$.stream") ===
                        true
                ? {
                    model,
                    stream: true,
                    stream_options: { include_usage: true },
                }
                : { model, stream: false },
        ),
    }),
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
export const mediaUrl = z.string().regex(
    /^https:\/\/[^\s/@:]+\.[^\s/@:]+(\/[^\s]*)?$/,
);
export const mediaReceipt = {
    id: z.string().min(1),
    status: z.literal("completed"),
    model: z.string().min(1),
    cost_usd: z.union([z.number(), z.string()]),
    usage: z.looseObject({}),
};

export const imageSource = z.union([
    mediaUrl,
    z.string().regex(
        /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+=*$/,
    ),
]);
export const audioSource = z.union([
    mediaUrl,
    z.string().regex(
        /^data:audio\/(mp3|mpeg|wav|m4a);base64,[A-Za-z0-9+/]+=*$/,
    ),
]);
