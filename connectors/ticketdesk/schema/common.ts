import { z } from "zod";

/**
 * Shared Ticketdesk input shapes.
 *
 * Ticketdesk ids are positive integers upstream. They travel as decimal
 * STRINGS here because the ownership gate resolves a binding key to a
 * non-empty string (engine `resolveTargets`); fns turn them back into
 * numbers at the wire.
 */
export const zNumericId = z.string().regex(/^[1-9]\d{0,15}$/);

export const zInboxId = zNumericId.describe(
    "The inbox_id of an inbox YOU OWN, as a string (from " +
        '/provision-inboxes or /list-inboxes), e.g. "123".',
);

export const zTicketId = zNumericId.describe(
    'The ticket_id, as a string (from /list-tickets), e.g. "42".',
);

export const zPriority = z.enum(["low", "medium", "high", "urgent"]);
export const zState = z.enum(["open", "closed"]);
export const zStateReason = z.enum(["completed", "not_planned", "duplicate"]);

/** Body of every ticket-scoped call: the owned inbox AND the ticket in it. */
export const zTicketRef = {
    inbox_id: zInboxId,
    ticket_id: zTicketId,
};
