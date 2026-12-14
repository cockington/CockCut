import type { EditorCore } from "@/core";
import { loadFonts } from "@/fonts/google-fonts";
import { translateLines } from "@/ai/translate";
import type { AiConnection } from "@/ai/client";
import {
	type CaptionStylePreset,
	getTemplateFonts,
} from "@/text-styles/presets";
import { updateTrackInSceneTracks } from "@/timeline";
import { buildEmptyTrack } from "@/timeline/placement";
import type { TextElement, TextTrack } from "@/timeline/types";
import { generateUUID } from "@/utils/id";
import {
	getCaptionText,
	getCaptionTracks,
	mergeCaptions,
	setCaptionText,
	splitCaptionAtWord,
} from "./captions";
import { changeTracks } from "./insert";
import { buildWrap, styleCaption } from "./style";
import { splitWords } from "./words";

/** The room between a caption and its translation, in shares of the height. */
const TRANSLATION_GAP = 0.015;
const TRANSLATION_SIZE = 0.72;

const getCanvasSize = ({ editor }: { editor: EditorCore }) =>
	editor.project.getActive().settings.canvasSize;

/** Changes captions of one track; leaving one out of the answer deletes it. */
function changeCaptions({
	editor,
	trackId,
	change,
}: {
	editor: EditorCore;
	trackId: string;
	change: (element: TextElement) => TextElement[];
}): void {
	changeTracks({
		editor,
		change: (tracks) =>
			updateTrackInSceneTracks({
				tracks,
				trackId,
				update: (track) =>
					track.type === "text"
						? { ...track, elements: track.elements.flatMap(change) }
						: track,
			}),
	});
}

function withText({
	element,
	text,
	canvasSize,
}: {
	element: TextElement;
	text: string;
	canvasSize: { width: number; height: number };
}): TextElement {
	const wrap = buildWrap({ element, canvasSize });
	return { ...element, ...setCaptionText({ element, text, wrap }) };
}

/** Rewrites captions, by id. The ones left without any words go away. */
export function rewriteCaptions({
	editor,
	trackId,
	texts,
}: {
	editor: EditorCore;
	trackId: string;
	texts: Map<string, string>;
}): void {
	if (texts.size === 0) return;
	const canvasSize = getCanvasSize({ editor });
	changeCaptions({
		editor,
		trackId,
		change: (element) => {
			const text = texts.get(element.id);
			if (text === undefined) return [element];
			return splitWords({ text }).length > 0
				? [withText({ element, text, canvasSize })]
				: [];
		},
	});
}

/** Cuts a caption before one of the words of a text it is about to get. */
export function splitCaption({
	editor,
	trackId,
	id,
	text,
	index,
}: {
	editor: EditorCore;
	trackId: string;
	id: string;
	text: string;
	index: number;
}): string | null {
	const canvasSize = getCanvasSize({ editor });
	const newId = generateUUID();
	let isDone = false;
	changeCaptions({
		editor,
		trackId,
		change: (element) => {
			if (element.id !== id) return [element];
			const changed = withText({ element, text, canvasSize });
			const wrap = buildWrap({ element, canvasSize });
			const halves = splitCaptionAtWord({ element: changed, index, wrap });
			if (!halves) return [changed];
			isDone = true;
			const { left, right, at } = halves;
			const add = (a: number, b: number) => (a + b) as TextElement["duration"];
			return [
				{
					...changed,
					...left,
					animationOut: undefined,
					duration: add(at, 0),
				},
				{
					...changed,
					...right,
					id: newId,
					animationIn: undefined,
					startTime: add(changed.startTime, at),
					trimStart: add(changed.trimStart, at),
					duration: add(changed.duration, -at),
				},
			];
		},
	});
	return isDone ? newId : null;
}

export function mergeWithNext({
	editor,
	trackId,
	id,
}: {
	editor: EditorCore;
	trackId: string;
	id: string;
}): void {
	const captions =
		getCaptionTracks({ tracks: editor.scenes.getActiveScene().tracks }).find(
			(track) => track.id === trackId,
		)?.captions ?? [];
	const index = captions.findIndex((caption) => caption.id === id);
	const first = captions[index];
	const second = captions[index + 1];
	if (!first || !second) return;
	const wrap = buildWrap({
		element: first,
		canvasSize: getCanvasSize({ editor }),
	});
	const merged = {
		...first,
		...mergeCaptions({ first, second, wrap }),
		animationOut: second.animationOut,
	};
	changeCaptions({
		editor,
		trackId,
		change: (element) =>
			element.id === id ? [merged] : element.id === second.id ? [] : [element],
	});
}

export function deleteCaption({
	editor,
	trackId,
	id,
}: {
	editor: EditorCore;
	trackId: string;
	id: string;
}): void {
	changeCaptions({
		editor,
		trackId,
		change: (element) => (element.id === id ? [] : [element]),
	});
}

/** Which words stand out in each caption, by id. */
export function markWords({
	editor,
	trackId,
	marks,
}: {
	editor: EditorCore;
	trackId: string;
	marks: Map<string, number[]>;
}): void {
	changeCaptions({
		editor,
		trackId,
		change: (element) => {
			const own = marks.get(element.id);
			if (!own) return [element];
			return [
				{
					...element,
					caption: {
						...element.caption,
						marks: own.length > 0 ? own : undefined,
					},
				},
			];
		},
	});
}

export async function applyStyle({
	editor,
	trackId,
	style,
	size,
}: {
	editor: EditorCore;
	trackId: string;
	style: CaptionStylePreset;
	size: number;
}): Promise<void> {
	await loadFonts({ families: getTemplateFonts(style) });
	const canvasSize = getCanvasSize({ editor });
	changeCaptions({
		editor,
		trackId,
		change: (element) => [
			{ ...element, ...styleCaption({ element, style, size, canvasSize }) },
		],
	});
}

/** Gives the look and place of one caption to all the others on its track. */
export function matchCaptions({
	editor,
	trackId,
	source,
}: {
	editor: EditorCore;
	trackId: string;
	source: TextElement;
}): void {
	const wrap = buildWrap({
		element: source,
		canvasSize: getCanvasSize({ editor }),
	});
	const { look, animationIn, animationOut, animationLoop, effects } = source;
	changeCaptions({
		editor,
		trackId,
		change: (element) => [
			element.id === source.id
				? element
				: {
						...element,
						look,
						animationIn,
						animationOut,
						animationLoop,
						effects,
						params: {
							...source.params,
							content: wrap(getCaptionText({ element })),
						},
					},
		],
	});
}

/** Translates a track, in place or as a second line under it. */
export async function translateCaptions({
	editor,
	connection,
	trackId,
	language,
	keepsOriginal,
	signal,
}: {
	editor: EditorCore;
	connection: AiConnection;
	trackId: string;
	language: string;
	keepsOriginal: boolean;
	signal: AbortSignal;
}): Promise<number> {
	const getCaptions = () =>
		getCaptionTracks({ tracks: editor.scenes.getActiveScene().tracks }).find(
			({ id }) => id === trackId,
		)?.captions ?? [];
	const captions = getCaptions();
	const lines = await translateLines({
		connection,
		language,
		signal,
		lines: captions.map((element) => getCaptionText({ element })),
	});
	// Skip any that were deleted or rewritten in the meantime.
	const now = new Map(
		getCaptions().map((element) => [element.id, getCaptionText({ element })]),
	);
	const texts = new Map(
		captions.flatMap((element, index) =>
			now.get(element.id) === getCaptionText({ element })
				? [[element.id, lines[index]] as const]
				: [],
		),
	);
	if (!keepsOriginal) {
		rewriteCaptions({ editor, trackId, texts });
		return texts.size;
	}

	const canvasSize = getCanvasSize({ editor });
	const elements = getCaptions().flatMap((element): TextElement[] => {
		const text = texts.get(element.id);
		if (!text) return [];
		const { params } = element;
		const small = {
			...element,
			id: generateUUID(),
			name: `${element.name} (${language})`,
			animationLoop: undefined,
			// Its words come in another order, so there are no times for them.
			caption: { translationOf: trackId },
			params: {
				...params,
				fontSize:
					Math.round(Number(params.fontSize) * TRANSLATION_SIZE * 10) / 10,
			},
		};
		const wrap = buildWrap({ element: small, canvasSize });
		const content = wrap(text);
		const getHeight = (caption: TextElement, lineCount: number) =>
			(Number(caption.params.fontSize) / 90) *
			canvasSize.height *
			Number(caption.params.lineHeight ?? 1.2) *
			lineCount;
		const distance =
			(getHeight(element, String(params.content).split("\n").length) +
				getHeight(small, content.split("\n").length)) /
				2 +
			TRANSLATION_GAP * canvasSize.height;
		return [
			{
				...small,
				params: {
					...small.params,
					content,
					"transform.positionY":
						Number(params["transform.positionY"] ?? 0) + Math.round(distance),
				},
			},
		];
	});
	if (elements.length === 0) return 0;
	const track: TextTrack = {
		...buildEmptyTrack({ id: generateUUID(), type: "text", name: language }),
		elements,
	};
	changeTracks({
		editor,
		change: (tracks) => ({ ...tracks, overlay: [track, ...tracks.overlay] }),
	});
	return elements.length;
}
