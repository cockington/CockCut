import { Pacer } from "@/audio/pacer";
import type { EditorCore } from "@/core";
import { addSoundToMedia } from "@/media/add-sound";
import type { MediaAsset } from "@/media/types";
import { LIBRARY_SOUNDS } from "./effects";
import { getTrackSeconds, LIBRARY_TRACKS, makeTrack } from "./music";
import { LIBRARY_RATE, makeSound } from "./synth";

/** Made sounds are kept for a while: people listen, then add. */
const MAX_KEPT = 6;
const kept = new Map<string, Promise<Float32Array[]>>();

/** The sound itself. Nothing is downloaded: the recipe is played here. */
export function renderLibrarySound(key: string): Promise<Float32Array[]> {
	const known = kept.get(key);
	if (known) return known;
	const sound = LIBRARY_SOUNDS.find((candidate) => candidate.key === key);
	const track = LIBRARY_TRACKS.find((candidate) => candidate.key === key);
	let made: Promise<Float32Array[]>;
	if (sound) made = Promise.resolve(makeSound(sound.recipe));
	else if (track) made = makeTrack({ track, pacer: new Pacer() });
	else return Promise.reject(new Error(`Unknown sound: ${key}`));
	kept.set(key, made);
	if (kept.size > MAX_KEPT) {
		const [oldest] = kept.keys();
		kept.delete(oldest);
	}
	return made;
}

export function getLibrarySeconds(key: string): number {
	const track = LIBRARY_TRACKS.find((candidate) => candidate.key === key);
	return track
		? getTrackSeconds(track)
		: (LIBRARY_SOUNDS.find((sound) => sound.key === key)?.recipe.seconds ?? 0);
}

/** Puts a sound of the library in Media, or finds it there. */
export async function makeLibrarySound({
	editor,
	key,
}: {
	editor: EditorCore;
	key: string;
}): Promise<MediaAsset | null> {
	const name = [...LIBRARY_SOUNDS, ...LIBRARY_TRACKS].find(
		(sound) => sound.key === key,
	)?.name;
	if (!name) return null;
	const there = editor.media
		.getAssets()
		.find(
			(asset) =>
				asset.type === "audio" &&
				asset.name === `${name}.wav` &&
				Math.abs((asset.duration ?? 0) - getLibrarySeconds(key)) < 0.1,
		);
	if (there) return there;
	return addSoundToMedia({
		editor,
		channels: await renderLibrarySound(key),
		sampleRate: LIBRARY_RATE,
		name,
	});
}
