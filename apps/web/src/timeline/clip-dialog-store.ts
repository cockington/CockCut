import { create } from "zustand";
import type { ElementRef } from "./types";

export type ClipDialog =
	| { type: "crop"; clip: ElementRef }
	| { type: "replace"; clip: ElementRef }
	| { type: "paste-attributes" };

/** The window opened for a clip. Menus close, so they can't hold it. */
export const useClipDialogStore = create<{ dialog: ClipDialog | null }>()(
	() => ({ dialog: null }),
);

export const openClipDialog = (dialog: ClipDialog) =>
	useClipDialogStore.setState({ dialog });

export const closeClipDialog = () =>
	useClipDialogStore.setState({ dialog: null });
