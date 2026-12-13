import type { SceneTracks, VideoTrack } from "@/timeline";
import { mediaTime, type MediaTime } from "@/wasm";

/** Every track that holds video clips and images, main track first. */
export function getVideoTracks({
	tracks,
}: {
	tracks: SceneTracks;
}): VideoTrack[] {
	return [
		tracks.main,
		...tracks.overlay.filter((track) => track.type === "video"),
	];
}

/**
 * Where a clip dropped on top of another one goes: the first space after it that
 * is long enough. Null if there is no clip at that time.
 */
export function findSlotAfterClip({
	elements,
	time,
	duration,
}: {
	elements: readonly { startTime: MediaTime; duration: MediaTime }[];
	time: number;
	duration: MediaTime;
}): MediaTime | null {
	const sorted = [...elements].sort((a, b) => a.startTime - b.startTime);
	const index = sorted.findIndex(
		(element) =>
			time >= element.startTime && time < element.startTime + element.duration,
	);
	if (index < 0) return null;

	let start = sorted[index].startTime + sorted[index].duration;
	for (const next of sorted.slice(index + 1)) {
		if (next.startTime - start >= duration) break;
		start = next.startTime + next.duration;
	}
	return mediaTime({ ticks: start });
}
