import { TracksSnapshotCommand } from "@/commands";
import type { EditorCore } from "@/core";
import { loadFonts } from "@/fonts/google-fonts";
import { getCaptionStyle, getTemplateFonts } from "@/text-styles/presets";
import { buildEmptyTrack } from "@/timeline/placement";
import type { SceneTracks, TextElement, TextTrack } from "@/timeline/types";
import { generateUUID } from "@/utils/id";
import { mediaTimeFromSeconds, TICKS_PER_SECOND } from "@/wasm";
import { buildSubtitleTextElement } from "./build-subtitle-text-element";
import { getCaptionTracks, isCaption } from "./captions";
import { styleCaption } from "./style";
import type { SubtitleCue } from "./types";

/** A stretch of the timeline, in ticks. */
export type TimeSpan = Pick<TextElement, "startTime" | "duration">;

/** Swaps the tracks in one step that can be undone. */
export function changeTracks({
	editor,
	change,
}: {
	editor: EditorCore;
	change: (tracks: SceneTracks) => SceneTracks;
}): void {
	const before = editor.scenes.getActiveScene().tracks;
	const after = change(before);
	if (after === before) return;
	editor.command.execute({
		command: new TracksSnapshotCommand({ before, after }),
	});
}

/** Without the captions, nor the tracks that had nothing else. */
export function removeCaptions({
	tracks,
	trackId,
	spans,
}: {
	tracks: SceneTracks;
	/** Missing: from every track. */
	trackId?: string;
	/** Missing: at any time. */
	spans?: TimeSpan[];
}): SceneTracks {
	const isInside = ({ startTime, duration }: TimeSpan) =>
		!spans ||
		spans.some(
			(span) =>
				startTime < span.startTime + span.duration &&
				startTime + duration > span.startTime,
		);
	return {
		...tracks,
		overlay: tracks.overlay.flatMap((track) => {
			if (track.type !== "text" || (trackId && track.id !== trackId))
				return [track];
			const elements = track.elements.filter(
				(element) => !isCaption({ element }) || !isInside(element),
			);
			if (elements.length === track.elements.length) return [track];
			return elements.length > 0 ? [{ ...track, elements }] : [];
		}),
	};
}

/** Puts captions on a new track on top, or among the ones that stay. */
export async function insertCaptions({
	editor,
	captions,
	styleType,
	size,
	position,
	replacesOld,
	spans,
}: {
	editor: EditorCore;
	captions: SubtitleCue[];
	styleType: string | null;
	/** In percent. */
	size: number;
	/** In percent of the height, from the middle down. */
	position: number;
	replacesOld: boolean;
	/** They are only about these; the captions of the rest stay. */
	spans?: TimeSpan[];
}): Promise<string | null> {
	if (captions.length === 0) return null;
	const style = styleType ? getCaptionStyle(styleType) : undefined;
	// Lines are measured, so the font has to be there.
	if (style) await loadFonts({ families: getTemplateFonts(style) });

	const { canvasSize } = editor.project.getActive().settings;
	const elements = captions.map((caption, index): TextElement => {
		const element: TextElement = {
			...buildSubtitleTextElement({ index, caption, canvasSize }),
			id: generateUUID(),
			caption: {
				words: caption.words?.map(({ start, end }) => ({
					start: Math.round(start * TICKS_PER_SECOND),
					end: Math.round(end * TICKS_PER_SECOND),
				})),
			},
		};
		// Files can bring their own looks.
		if (!style || caption.style) return element;
		const styled = {
			...element,
			...styleCaption({ element, style, size, canvasSize }),
		};
		return {
			...styled,
			params: {
				...styled.params,
				"transform.positionX": getPositionX({
					align: style.align,
					canvasSize,
				}),
				"transform.positionY": Math.round((position / 100) * canvasSize.height),
			},
		};
	});

	const track: TextTrack = {
		...buildEmptyTrack({
			id: generateUUID(),
			type: "text",
			name: "Captions",
		}),
		elements: separate({ elements }),
	};
	let { id } = track;
	changeTracks({
		editor,
		change: (tracks) => {
			if (!replacesOld)
				return { ...tracks, overlay: [track, ...tracks.overlay] };
			const kept = removeCaptions({ tracks, spans });
			const home = getCaptionTracks({ tracks: kept }).find(
				({ captions: [first] }) => !first.caption?.translationOf,
			);
			if (!home) return { ...kept, overlay: [track, ...kept.overlay] };
			id = home.id;
			return {
				...kept,
				overlay: kept.overlay.map((old) =>
					old.type === "text" && old.id === id
						? {
								...old,
								elements: separate({
									elements: [...old.elements, ...elements],
								}),
							}
						: old,
				),
			};
		},
	});
	return id;
}

function getPositionX({
	align = "center",
	canvasSize: { width },
}: {
	align?: "left" | "center" | "right";
	canvasSize: { width: number };
}): number {
	if (align === "center") return 0;
	return Math.round(width * (align === "left" ? -0.4 : 0.4));
}

/** On one track, each has to end before the next one starts. */
function separate({ elements }: { elements: TextElement[] }): TextElement[] {
	const shortest = mediaTimeFromSeconds({ seconds: 0.04 });
	const sorted = [...elements].sort((a, b) => a.startTime - b.startTime);
	return sorted.flatMap((element, index) => {
		const next = sorted[index + 1];
		const room = next
			? next.startTime - element.startTime
			: Number.POSITIVE_INFINITY;
		// Two at the very same time: only the last one has room.
		if (room < shortest) return [];
		return room < element.duration
			? [{ ...element, duration: room as TextElement["duration"] }]
			: [element];
	});
}
