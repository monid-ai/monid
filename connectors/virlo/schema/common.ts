import { z } from "zod";

/**
 * Fragments shared by two or more virlo endpoints. Every field mirrors the
 * vendor's published OpenAPI (https://api.virlo.ai/openapi.json, read
 * 2026-12-04): the same names, enums and bounds, every object strict.
 * Defaults are DOCUMENTED in each describe and never authored: the vendor's
 * server-side default stands. The vendor rejects unknown parameters with a
 * 400, and the strict objects refuse them before the wire.
 */

export const zPlatform = z.enum(["tiktok", "youtube", "instagram"]);

/** YYYY-MM-DD. */
export const zIsoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** Page size on the paged trend, hook and sound reads: 1-100. */
export const zLimit = z.number().int().min(1).max(100);

/** 1-indexed page number. */
export const zPage = z.number().int().min(1);

/** A GET with no query parameters. */
export const zNoQuery = z.object({}).strict();

/** First-frame visual hook types (hooks search and trending). */
export const zVisualHookType = z.enum([
    "text_hook",
    "extreme_closeup",
    "before_state",
    "shocking_image",
    "aesthetic_setup",
    "person_speaking_to_camera",
    "motion_action",
    "crowded_scene",
    "mystery_object",
    "dramatic_zoom",
    "animal_pet",
    "product_reveal",
]);

/** Content categories of a hook's source video. */
export const zHookCategory = z.enum([
    "art_design",
    "automotive",
    "beauty",
    "business_career",
    "crafts_diy",
    "education",
    "entertainment",
    "fashion",
    "finance",
    "fitness",
    "food_beverage",
    "gaming",
    "health_wellness",
    "home_garden",
    "kids_content",
    "lifestyle",
    "music",
    "news_politics",
    "parenting_family",
    "pets",
    "real_estate",
    "relationships_dating",
    "religion_spirituality",
    "science_nature",
    "sports",
    "tech",
    "travel",
    "other",
]);

/** Topic Trends categories, for the category filters' descriptions. */
export const TOPIC_CATEGORIES = "entertainment, memes, sports, " +
    "fashion_beauty, gaming_tech, lifestyle, politics, news";
