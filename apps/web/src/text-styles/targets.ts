import { findNearestClip } from "@/clip-animations";
import type { EditorCore } from "@/core";
import type {
	ElementRef,
	SceneTracks,
	TextElement,
	TextTrack,
} from "@/timeline";

export function getTextTracks({
	tracks,
}: {
	tracks: SceneTracks;
}): TextTrack[] {
	return tracks.overlay.filter((track) => track.type === "text");
}

/** The selected texts, or else the one at the playhead. */
export function getTargetTexts({ editor }: { editor: EditorCore }): {
	ref: ElementRef;
	element: TextElement;
}[] {
	const tracks = getTextTracks({
		tracks: editor.scenes.getActiveScene().tracks,
	});
	const selected = editor.selection
		.getSelectedElements()
		.flatMap(({ trackId, elementId }) => {
			const element = tracks
				.find(({ id }) => id === trackId)
				?.elements.find(({ id }) => id === elementId);
			return element ? [{ ref: { trackId, elementId }, element }] : [];
		});
	if (selected.length > 0) return selected;
	const nearest = findNearestClip({
		tracks,
		time: editor.playback.getCurrentTime(),
	});
	// Changing a text that isn't on screen would look like nothing happened.
	return nearest && nearest.distance === 0
		? [
				{
					ref: { trackId: nearest.trackId, elementId: nearest.clip.id },
					element: nearest.clip,
				},
			]
		: [];
}
