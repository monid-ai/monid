import { z } from "zod";

/**
 * /v1/diagram query params — mirrors the vendor OpenAPI
 * (https://docs.chartquery.com). Optionality only; strict, so an unknown key is rejected.
 * `share` is not an input: the endpoint always sends it.
 */
export const zChartqueryDiagramQueryParams = z.strictObject({
    type: z.enum([
        "mermaid",
        "graphviz",
        "plantuml",
        "d2",
        "svgbob",
        "nomnoml",
        "blockdiag",
        "seqdiag",
        "actdiag",
        "nwdiag",
        "bpmn",
        "erd",
        "excalidraw",
        "ditaa",
        "vega",
        "vegalite",
        "wavedrom",
        "wireviz",
        "c4plantuml",
        "structurizr",
        "tikz",
        "pikchr",
        "umlet",
        "symbolator",
        "packetdiag",
        "rackdiag",
        "bytefield",
        "dbml",
    ]).describe(
        "Diagram language.",
    ),
    query: z.string().min(1).describe(
        "Diagram source code, e.g. graph TD; A-->B for Mermaid.",
    ),
    format: z.enum(["svg", "png", "jpeg", "pdf"]).describe(
        "Image format. Default svg.",
    ).optional(),
});
