import { z } from "zod";

/**
 * Fragments shared by two or more Rewuu endpoints. Every field mirrors the
 * public REST API documentation (https://rewuu.com/docs/api, read
 * 2026-12-12): the same names, bounds and optionality, every object strict.
 * Nothing here reads Rewuu's engine or its internals.
 */

/** Rewuu ids are UUIDs; the API answers 404 for a path that is not one. */
export const zRewuuId = z.uuid();

/** ISO 8601 date and time; the API requires a time zone where one is taken. */
export const zRewuuDateTime = z.iso.datetime({ offset: true });

/** Opaque page cursor from the page before; null on the last page. */
export const zCursor = z.string().min(1).max(512).describe(
    "`next_cursor` from the page before; null on the last page.",
);

/** GET /forms: 1 to 100 a page, 25 if left out. */
export const zFormsListQuery = z.strictObject({
    limit: z.number().int().min(1).max(100).optional().describe(
        "Forms per page, 1 to 100. Rewuu's default is 25.",
    ),
    cursor: zCursor.optional(),
});

/** GET /conversations and GET /withdrawals: 1 to 50 a page, 20 by default. */
export const zFeedbackListQuery = z.strictObject({
    form_id: zRewuuId.optional().describe(
        "Only this form's rows. Omit for every form of the business.",
    ),
    limit: z.number().int().min(1).max(50).optional().describe(
        "Rows per page, 1 to 50. Rewuu's default is 20.",
    ),
    cursor: zCursor.optional(),
});

/** GET /conversations adds `since` to the shared feedback-list query. */
export const zConversationsListQuery = zFeedbackListQuery.extend({
    since: zRewuuDateTime.optional().describe(
        "Only conversations that reached the business at or after this " +
            "date and time.",
    ),
});

/** GET /individual-links may be narrowed to one form. */
export const zIndividualLinksQuery = z.strictObject({
    form_id: zRewuuId.optional().describe(
        "Only links for this form. Omit for every form of the business.",
    ),
});

/** An empty query object: the engine validates only what a doc declares. */
export const zNoQuery = z.strictObject({});
