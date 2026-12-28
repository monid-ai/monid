import { zAssistantBody, zCountry } from "../../../schema/common.ts";

/** cloro POST /v1/monitor/gemini request body (OpenAPI mirror). */
export const zGeminiBody = zAssistantBody.extend({
    country: zCountry.describe(
        "Uppercase ISO 3166-1 alpha-2 country code for the localized " +
            "response (for example US). Gemini is not available in BY, CN, " +
            "CU, IR and RU: a 400. The supported set is at GET " +
            "https://api.cloro.dev/v1/countries?model=gemini.",
    ),
});
