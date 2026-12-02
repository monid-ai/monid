import { z } from "zod";
import { zModelName, zWorkspaceSlug } from "../../../schema/common.ts";

/** POST /w/{workspace}/v1/{model}/upsert path params. */
export const zUpsertRecordPathParams = z.object({
    workspace: zWorkspaceSlug,
    model: zModelName,
}).strict();

/** POST /w/{workspace}/v1/{model}/upsert body: the record's own fields, plus
 *  an optional match rule. The fields depend on the model (read them with
 *  describe-model), so the body is an open object. */
export const zUpsertRecordBody = z.record(z.string(), z.any()).describe(
    "The record's fields, as the model defines them (read them with " +
        "postware#w/{workspace}/v1/schema/{model}), plus an optional " +
        'match: "identity" (the default, the model\'s own duplicate ' +
        "rules) or {identifiers: [...]}.",
);
