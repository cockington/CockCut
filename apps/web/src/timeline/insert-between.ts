import { omitTransition } from "@/transitions";
import { addMediaTime } from "@/wasm";
import type { SceneTracks, TimelineElement } from "./types";

/** `element` starts where one clip ends and the next may begin. */
export function insertBetween({
	tracks,
	trackId,
	element,
}: {
	tracks: SceneTracks;
	trackId: string;
	element: TimelineElement;
}): SceneTracks {
	const insert = <TTrack extends { id: string; elements: TimelineElement[] }>(
		track: TTrack,
	): TTrack => {
		if (track.id !== trackId) return track;
		// A transition stays on the cut it was on.
		const next = track.elements.find(
			({ startTime }) => startTime === element.startTime,
		);
		const transitionIn =
			next && "transitionIn" in next ? next.transitionIn : undefined;
		const elements = track.elements.map((other) =>
			other.startTime >= element.startTime
				? {
						...(other === next ? omitTransition(other) : other),
						startTime: addMediaTime({
							a: other.startTime,
							b: element.duration,
						}),
					}
				: other,
		);
		return {
			...track,
			elements: [
				...elements,
				transitionIn ? { ...element, transitionIn } : element,
			],
		};
	};
	return {
		overlay: tracks.overlay.map(insert),
		main: insert(tracks.main),
		audio: tracks.audio.map(insert),
	};
}
