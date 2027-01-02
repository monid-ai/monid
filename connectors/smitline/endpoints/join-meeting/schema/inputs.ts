import { z } from "zod";

/**
 * The fields of Smitline's call brief a meeting uses
 * (https://smitline.com/docs/rest-api). Left out on purpose:
 *   - `channel`, `task`: the connector sets them;
 *   - `canDo`, `carryFrom`, `forRequest`, `notify`: they work with the
 *     Smitline account's other calls, which a run must not reach;
 *   - `dialIn`: a meeting joined by phone is a phone call, at another price;
 *   - `to: "new"`: the room's link would only reach the caller after the
 *     meeting ended.
 */
const zItem = z.string().min(1).max(300);

export const zJoinMeetingBody = z.object({
    to: z.string().max(2048).regex(
        /^https:\/\/(?:(?:[a-z0-9-]+\.)*zoom\.us|teams\.microsoft\.com|teams\.live\.com|meet\.google\.com)\/\S+$/i,
    ).describe(
        "The meeting's invite link, on Zoom, Microsoft Teams or Google Meet, " +
            'e.g. "https://zoom.us/j/1234567890?pwd=abc". Include the ' +
            "passcode part of the link if it has one.",
    ),
    onBehalfOf: z.string().min(1).max(120).describe(
        'The person or business Smitline is there for, e.g. "Sam Lee". ' +
            "People in the meeting see it. Never an AI's or an app's name.",
    ),
    objective: z.string().min(1).max(1000).describe(
        'What Smitline should achieve in the meeting, e.g. "Join the ' +
            'launch review for Sam and note the new launch date."',
    ),
    maxMinutes: z.number().int().min(1).max(240).describe(
        "The longest Smitline may stay, in minutes. It leaves then at the " +
            "latest, so it caps what the run can cost ($0.15 a minute).",
    ),
    context: z.string().min(1).max(6000).describe(
        "Background Smitline needs to speak for the person: facts, names, " +
            "status updates to give, answers to likely questions.",
    ).optional(),
    questions: z.array(zItem).max(20).describe(
        "Questions to get answered in the meeting.",
    ).optional(),
    mayAgreeTo: z.array(zItem).max(20).describe(
        "What Smitline may agree to for the person. It commits to nothing " +
            "else.",
    ).optional(),
    mustNotShare: z.array(zItem).max(20).describe(
        "What Smitline must not tell the people in the meeting.",
    ).optional(),
    successCriteria: z.string().min(1).max(500).describe(
        "How to judge afterwards whether the objective was met.",
    ).optional(),
    tone: z.string().min(1).max(200).describe(
        'How Smitline should sound, e.g. "brief and friendly".',
    ).optional(),
    language: z.string().regex(/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})?$/).describe(
        'The language to speak, as a language tag such as "en" or "pt-BR".',
    ).optional(),
}).strict();
