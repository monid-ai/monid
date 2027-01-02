import { z } from "zod";

/** `GET /images` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zImagesQueryParams = z.object({
    q: z.string().min(1).describe("Required"),
    hl: z.string().min(2).max(2).describe("Localization").optional(),
    gl: z.string().min(2).max(2).describe(
        "ISO 3166-1 alpha-2 country code for geo-targeting (e.g., `us`, `de`, `uk`, `jp`). Prioritizes images from websites in the specified country.",
    ).optional(),
    imgsz: z.enum(["large", "medium", "icon"]).describe("Image Filters")
        .optional(),
    imgtype: z.enum(["photo", "clipart", "lineart", "gif", "face"]).describe(
        "Filter by image type. Accepted values: `photo` (photographs), `clipart` (clip art), `lineart` (line drawings), `gif` (animated GIFs), `face` (images containing faces).",
    ).optional(),
    imgcolor: z.enum([
        "color",
        "gray",
        "trans",
        "red",
        "orange",
        "yellow",
        "green",
        "teal",
        "blue",
        "purple",
        "pink",
        "white",
        "black",
        "brown",
    ]).describe(
        "Filter by dominant color. Accepted values: `color`, `gray`, `trans` (transparent), `red`, `orange`, `yellow`, `green`, `teal`, `blue`, `purple`, `pink`, `white`, `black`, `brown`.",
    ).optional(),
    imgar: z.enum(["tall", "square", "wide"]).describe(
        "Filter by aspect ratio. Accepted values: `tall` (portrait orientation), `square` (1:1 ratio), `wide` (landscape orientation).",
    ).optional(),
    tbs: z.string().max(500).describe(
        "Advanced Google filter string (e.g. isz:l to restrict to large images).",
    ).optional(),
    safe: z.enum(["active", "off"]).describe(
        "Safe search filtering. Accepted values: `active` (filter explicit content), `off` (no filtering). Recommended to set `active` for public-facing applications.",
    ).optional(),
    page: z.number().int().min(1).describe("Pagination").optional(),
}).strict();
