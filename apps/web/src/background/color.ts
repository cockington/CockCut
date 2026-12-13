import type { TBackground } from "@/project/types";

export const TRANSPARENT_BACKGROUND = "transparent";
export const DEFAULT_BACKGROUND_COLOR = TRANSPARENT_BACKGROUND;
/** What fills the empty parts where transparency can't be kept, like in an MP4. */
export const OPAQUE_BACKGROUND_COLOR = "#000000";

/** The usual sign for "nothing here", dark enough to leave the video alone. */
export const TRANSPARENCY_PATTERN =
	"repeating-conic-gradient(#3d3d3d 0 25%, #2c2c2c 0 50%) 0 0 / 16px 16px";

export function isTransparentBackground({
	background,
}: {
	background: TBackground;
}): boolean {
	return (
		background.type === "color" && background.color === TRANSPARENT_BACKGROUND
	);
}

export function getOpaqueBackground({
	background,
}: {
	background: TBackground;
}): TBackground {
	return isTransparentBackground({ background })
		? { type: "color", color: OPAQUE_BACKGROUND_COLOR }
		: background;
}
