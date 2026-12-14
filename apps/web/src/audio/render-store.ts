import { create } from "zustand";

/** How many clips are having their sound made, to say so in the panel. */
export const useSoundRenderStore = create<{
	count: number;
	start: () => void;
	finish: () => void;
}>()((set) => ({
	count: 0,
	start: () => set(({ count }) => ({ count: count + 1 })),
	finish: () => set(({ count }) => ({ count: count - 1 })),
}));
