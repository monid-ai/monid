import { z } from "zod";

/**
 * Output schemas for the UnlimitedScrapers v2 envelope — passthrough
 * DOCUMENTATION (AGENT.md: all-optional, item.or(record)), mirrored from the vendor's OpenAPI 3.1 spec
 * (https://api.unlimitedscrapers.com/openapi.json, 2026-12-14):
 *
 *   - v2's default `data` items are TikTok's OWN objects (every field
 *     TikTok returns: post/aweme, user, comment, sound, hashtag), so only
 *     the fields agents rely on are named; every object is loose and every
 *     field optional.
 *   - each item and the envelope also pass as a plain record, so
 *     `fields=clean`, `raw=true` and any vendor drift can never fail a paid
 *     run: the typed branch documents, it does not gate.
 *
 * The connector strips `cost_usd`, `credits_used` and `credits_remaining`
 * (provider.ts), so they are not part of the output.
 */
const zAny = z.record(z.string(), z.unknown());
const str = () => z.string().optional();
const num = () => z.number().optional();
const bool = () => z.boolean().optional();

/** TikTok's media address: signed CDN URLs that expire (x-expires). */
const zUrlList = z.looseObject({
    uri: str(),
    url_list: z.array(z.string()).optional(),
    width: num(),
    height: num(),
}).describe(
    "TikTok media address; url_list holds signed CDN URLs that expire.",
);

/** Added by the vendor to posts, users, comments and hashtags when TikTok's
 *  object has no field of that name. */
const zId = z.string().optional().describe(
    "Added by the vendor: the item's TikTok id as a string.",
);
const zUrl = z.string().nullable().optional().describe(
    "Added by the vendor: the item's tiktok.com page, or null.",
);
const zSearchCard = zAny.optional().describe(
    "Search results only: the other fields of TikTok's search result card.",
);

export const zTikTokUser = z.looseObject({
    id: zId,
    url: zUrl,
    uid: str().describe("Numeric user id (string)."),
    unique_id: str().describe("The handle, without @."),
    nickname: str(),
    sec_uid: str(),
    signature: str().describe("The bio."),
    region: str(),
    follower_count: num(),
    following_count: num(),
    total_favorited: num().describe("Likes received."),
    aweme_count: num().describe("Videos posted."),
    custom_verify: str(),
    enterprise_verify_reason: str(),
    verification_type: num(),
    avatar_thumb: zUrlList.optional(),
    avatar_larger: zUrlList.optional(),
    search_card: zSearchCard,
}).describe(
    "TikTok's user object: every field TikTok returns, plus id and url.",
);

export const zTikTokSound = z.looseObject({
    id: num().describe("TikTok's numeric id; can exceed 2^53, prefer id_str."),
    id_str: str(),
    title: str(),
    author: str(),
    album: str(),
    duration: num().describe("Seconds."),
    is_original: bool(),
    user_count: num().describe("Videos using the sound."),
    owner_id: str(),
    owner_handle: str(),
    play_url: zUrlList.optional(),
    cover_large: zUrlList.optional(),
}).describe("TikTok's sound (music) object: every field TikTok returns.");

export const zTikTokHashtag = z.looseObject({
    id: zId,
    url: zUrl,
    cid: str().describe("Hashtag (challenge) id; pass it as ch_id."),
    cha_name: str(),
    desc: str(),
    view_count: num(),
    user_count: num(),
    use_count: num(),
    search_card: zSearchCard,
}).describe(
    "TikTok's hashtag (challenge) object: every field TikTok returns, plus id and url.",
);

export const zTikTokPost = z.looseObject({
    id: zId,
    url: zUrl,
    aweme_id: str(),
    desc: str().describe("The caption."),
    create_time: num().describe("Unix seconds."),
    region: str(),
    is_top: num().describe("1 when pinned on the profile."),
    share_url: str(),
    author: zTikTokUser.or(zAny).optional(),
    music: zTikTokSound.or(zAny).optional(),
    statistics: z.looseObject({
        play_count: num(),
        digg_count: num().describe("Likes."),
        comment_count: num(),
        share_count: num(),
        collect_count: num().describe("Saves."),
    }).optional(),
    video: z.looseObject({
        duration: num().describe("Milliseconds."),
        width: num(),
        height: num(),
        play_addr: zUrlList.optional(),
        download_addr: zUrlList.optional(),
        cover: zUrlList.optional(),
    }).optional(),
    text_extra: z.array(zAny).optional().describe(
        "Hashtags and @mentions in the caption.",
    ),
    image_post_info: zAny.nullable().optional().describe(
        "Photo posts: the images.",
    ),
    search_card: zSearchCard,
}).describe(
    "TikTok's post (aweme) object: every field TikTok returns, plus id and url.",
);

export const zTikTokComment = z.looseObject({
    id: zId,
    cid: str(),
    text: str(),
    aweme_id: str(),
    create_time: num().describe("Unix seconds."),
    digg_count: num().describe("Likes."),
    reply_comment_total: num(),
    comment_language: str(),
    user: zTikTokUser.or(zAny).optional(),
}).describe("TikTok's comment object: every field TikTok returns, plus id.");

export const zTikTokProfile = z.looseObject({
    id: zId,
    url: zUrl,
    common: zAny.optional().describe(
        "user_profile_info {uid, username, nickname, sec_uid, avatar}, user_statics_info, user_account_info {is_private_account}.",
    ),
    header: zAny.optional().describe(
        "Follower, following and like counts as TikTok lays them out.",
    ),
    nav_bar: zAny.optional(),
    profile_tab: zAny.optional(),
}).describe(
    "TikTok's profile answer (common, header, nav_bar, profile_tab), every field, plus id and url.",
);

export const zTikTokSuggestion = z.looseObject({
    content: str().describe("The suggested search text."),
    word_record: zAny.optional(),
    extra_info: zAny.optional(),
}).describe("TikTok's search suggestion: every field TikTok returns.");

/** The vendor envelope (billing fields stripped by the connector). */
function envelope(data: z.ZodType) {
    return z.looseObject({
        ok: bool(),
        data,
        cursor: z.string().nullable().optional().describe(
            "Pass back as cursor for the next page; null on the last page.",
        ),
        has_more: bool(),
        request_id: str(),
        endpoint: str(),
        target: zAny.optional().describe(
            "How the target was resolved (username -> user_id, ...).",
        ),
        meta: zAny.optional().describe(
            "attempts, duration_ms; meta.tiktok: TikTok's other top-level fields (e.g. total).",
        ),
    }).or(zAny);
}

/** A list endpoint's output: `data` is the page's items. */
export const zListOutput = (item: z.ZodType) =>
    envelope(z.array(item.or(zAny)).or(zAny));
/** A single-object endpoint's output: `data` is the object. */
export const zObjectOutput = (item: z.ZodType) => envelope(item.or(zAny));
