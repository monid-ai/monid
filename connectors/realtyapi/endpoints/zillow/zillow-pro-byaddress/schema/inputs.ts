import { z } from "zod";
import { zZillowAddress } from "../../../../schema/zillow.ts";

/** `GET zillow.realtyapi.io/pro/byaddress` query params. */
export const zZillowProByAddressQueryParams = z.object({
    propertyaddress: zZillowAddress,
}).strict();
