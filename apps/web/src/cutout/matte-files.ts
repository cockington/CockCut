import type { MediaAsset } from "@/media/types";

/** Only files with this name are ever tidied up. */
export const MATTE_NAME = "cutout-matte";

/**
 * Mattes that no clip uses anymore. Only safe right after a project opens, as
 * undo could still bring the others back.
 */
export function findUnusedMattes({
	assets,
	scenes,
}: {
	assets: MediaAsset[];
	scenes: unknown;
}): string[] {
	const mattes = assets.filter(
		({ ephemeral, name }) => ephemeral && name.startsWith(MATTE_NAME),
	);
	if (mattes.length === 0) return [];
	const text = JSON.stringify(scenes);
	return mattes.filter(({ id }) => !text.includes(id)).map(({ id }) => id);
}
