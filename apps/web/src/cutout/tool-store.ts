import { create } from "zustand";

export type CutoutTool = "keep" | "erase" | "pick";

/** What the pointer does on the preview while the Cutout tab is open. */
export const useCutoutToolStore = create<{
	active: { elementId: string; tool: CutoutTool } | null;
	size: number;
	softness: number;
}>()(() => ({ active: null, size: 0.08, softness: 0.3 }));
