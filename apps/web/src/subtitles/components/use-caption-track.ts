import { useMemo } from "react";
import { useEditor } from "@/editor/use-editor";
import { type CaptionTrack, getCaptionTracks } from "../captions";
import { useCaptionsStore } from "../store";

/** The tracks with captions, and the one the panel works on. */
export function useCaptionTrack(): {
	tracks: CaptionTrack[];
	track: CaptionTrack | null;
} {
	const sceneTracks = useEditor(
		(editor) => editor.scenes.getActiveSceneOrNull()?.tracks,
	);
	const trackId = useCaptionsStore((state) => state.trackId);
	const tracks = useMemo(
		() => (sceneTracks ? getCaptionTracks({ tracks: sceneTracks }) : []),
		[sceneTracks],
	);
	const track =
		tracks.find(({ id }) => id === trackId) ??
		tracks.find(
			({ captions }) => captions[0].caption?.translationOf === undefined,
		) ??
		tracks[0] ??
		null;
	return { tracks, track };
}
