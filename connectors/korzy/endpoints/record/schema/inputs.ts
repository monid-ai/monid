import { z } from "zod";

/** Path parameters for `GET /v1/records/{id}`. */
export const zRecordPathParams = z.object({
    id: z.string().min(1).max(400).describe(
        "Item ID returned by `korzy#v1/lookup` or `korzy#v1/batch`, " +
            "formatted as `<layer>:<record id>` (for example " +
            "`parcel:37183-676db8ae68362b7a3685` or `power_plants:57695`). " +
            "A bare parcel `korzy_id` is also accepted. URL-encoded " +
            "automatically.",
    ),
}).strict();
