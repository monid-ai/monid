import { z } from "zod";

/**
 * An http or https URL, as both endpoints take one.
 *
 * What the engine enforces is the COMPILED JSON Schema, and zod drops
 * `format: uri` once a regex is chained to `z.url()`, so the pattern itself
 * carries the syntax: scheme, optional userinfo, a host (a name, an IPv4
 * address or a bracketed IPv6 address), an optional numeric port, then path,
 * query and fragment without whitespace. It is written without the `i` flag,
 * which the compiled schema drops too, so both letter cases are spelled out.
 * `format: uri` is not added back on purpose: it refuses the unescaped
 * non-ASCII paths a browser opens.
 */
export const zHttpUrl = z.url({ protocol: /^https?$/ }).regex(
    /^[Hh][Tt][Tt][Pp][Ss]?:\/\/(?:[^\s/?#@]+@)?(?:\[[0-9A-Fa-f:.]+\]|[^\s/?#@:\[\]]+)(?::[0-9]{1,5})?(?:[/?#]\S*)?$/,
);
