import { defineEndpoint } from "@shared/core";
import { zImagesQueryParams } from "./schema/inputs.ts";

/** GET /images — Google Images Search. */
export default defineEndpoint({
    meta: {
        displayName: "Google Images Search",
        summary:
            "Search Google Images and get thumbnail, original image URL, size, source page and title.",
        description:
            "Search Google Images and get the results as a JSON array: position, title, link to the source page, the original image URL with its pixel width and height, a thumbnail, the source site and whether Google marks it a product. Filter by size, type (photo, clipart, line art, GIF, face), color and aspect ratio, set safe search, localize with country (gl) and language (hl), and paginate with page. Suited to visual research, asset discovery and giving an agent image URLs to pass to a vision model. For the web results use scrappa#search.",
        docsUrl: "https://scrappa.co/docs/google-images-api/google_images",
        categories: ["image-search"],
        notes: [
            "The output is a bare JSON array of images, not an object.",
            "`original` is the full-size image URL and `link` the page that hosts it; check the source site's license before reusing an image.",
            "`page` starts at 1.",
        ],
    },
    request: { method: "GET", path: "/images" },
    input: {
        schema: {
            queryParams: zImagesQueryParams,
        },
    },
});
