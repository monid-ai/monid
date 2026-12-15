/** Shared input normalization only; no pricing, inventory or admission logic. */
export const normalizeGpuModel = (name: string) =>
    name.toUpperCase().replace(/NVIDIA|AMD/g, "").replace(/[^A-Z0-9]/g, "");
export const MACHINE_GPU_NAMES = {
    "RTX 5090": "RTX 5090",
    "RTX 4090": "RTX 4090",
    "RTX 6000Ada": "RTX 6000 Ada",
    "A100 PCIE": "A100 PCIe",
    "A100 SXM4": "A100 SXM4",
} as const;
export type MachineGpu =
    typeof MACHINE_GPU_NAMES[keyof typeof MACHINE_GPU_NAMES];
export function machineGpuName(name?: string | null): MachineGpu | undefined {
    return Object.values(MACHINE_GPU_NAMES).find((model) =>
        normalizeGpuModel(model) === normalizeGpuModel(name ?? "")
    );
}
