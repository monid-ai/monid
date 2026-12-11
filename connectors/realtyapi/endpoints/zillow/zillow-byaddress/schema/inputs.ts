import { z } from "zod";
import { zZillowAddress } from "../../../../schema/zillow.ts";

/** `GET zillow.realtyapi.io/byaddress` query params. */
export const zZillowByAddressQueryParams = z.object({
    propertyaddress: zZillowAddress,
}).strict();
