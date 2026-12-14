import { toast } from "sonner";
import type { EditorCore } from "@/core";
import { getCroppedSize, shapeCrop } from "@/crop/geometry";
import { cleanCutout, getUsableMatte } from "@/cutout/settings";
import type { MediaAsset } from "@/media/types";
import { getTimelineDurationForSourceSpan } from "@/retime";
import { getSourceSpan } from "@/speed/change-speed";
import {
	addMediaTime,
	mediaTimeFromSeconds,
	roundMediaTime,
	subMediaTime,
	ZERO_MEDIA_TIME,
} from "@/wasm";
import { toElementDurationTicks } from "./creation";
import { buildElementFromMedia } from "./element-utils";
import { findTrackInSceneTracks } from "./track-element-update";
import type {
	AudioElement,
	ElementRef,
	ImageElement,
	TimelineElement,
	VideoElement,
} from "./types";

export type ReplaceableElement = VideoElement | ImageElement | AudioElement;

export function findReplaceable({
	editor,
	trackId,
	elementId,
}: ElementRef & { editor: EditorCore }): ReplaceableElement | null {
	const element = findTrackInSceneTracks({
		tracks: editor.scenes.getActiveScene().tracks,
		trackId,
	})?.elements.find(({ id }) => id === elementId);
	return element?.type === "video" ||
		element?.type === "image" ||
		element?.type === "audio"
		? element
		: null;
}

/** Sound can't take the place of a picture, nor the other way around. */
export const canReplaceWith = ({
	element,
	asset,
}: {
	element: ReplaceableElement;
	asset: Pick<MediaAsset, "type" | "ephemeral">;
}): boolean =>
	!asset.ephemeral && (asset.type === "audio") === (element.type === "audio");

/** How much of a file the clip plays, in ticks of the file. */
export function getNeededSpan({
	element,
}: {
	element: ReplaceableElement;
}): number {
	return element.type === "image"
		? element.duration
		: getSourceSpan({ element });
}

type MediaInfo = Pick<
	MediaAsset,
	"id" | "type" | "name" | "duration" | "width" | "height"
>;

/**
 * The clip with another file in it: same place, look and speed. It only gets
 * shorter if the file is. What was about the old picture itself is dropped.
 */
export function buildReplacement({
	element,
	asset,
	previous,
	start = 0,
}: {
	element: ReplaceableElement;
	asset: MediaInfo;
	/** The file it had, if it's still there. */
	previous?: Pick<MediaAsset, "width" | "height">;
	/** Where in the new file to begin, in seconds. */
	start?: number;
}): Partial<TimelineElement> {
	const fresh = buildElementFromMedia({
		mediaId: asset.id,
		mediaType: asset.type,
		name: asset.name,
		duration: toElementDurationTicks({ seconds: asset.duration }),
		startTime: element.startTime,
	});
	const patch: Record<string, unknown> = {
		type: fresh.type,
		name: asset.name,
		mediaId: asset.id,
		// A sound from a library is a file of the project from now on.
		...(fresh.type === "audio" && {
			sourceType: "upload",
			sourceUrl: undefined,
			buffer: undefined,
		}),
		params: { ...fresh.params, ...element.params },
		beats: undefined,
		reversedFrom: undefined,
	};

	if (element.type !== "audio") {
		const { crop, cutout } = element;
		if (crop && previous?.width && previous.height) {
			const old = getCroppedSize({
				crop,
				width: previous.width,
				height: previous.height,
			});
			patch.crop = shapeCrop({
				crop,
				ratio:
					old.width /
					old.height /
					((asset.width ?? previous.width) / (asset.height ?? previous.height)),
			});
		}
		patch.cutout =
			cutout &&
			cleanCutout({ ...cutout, matte: undefined, strokes: undefined });
	}

	if (fresh.type === "image") {
		return {
			...patch,
			trimStart: ZERO_MEDIA_TIME,
			trimEnd: ZERO_MEDIA_TIME,
			sourceDuration: undefined,
			retime: undefined,
			sound: undefined,
			isSourceAudioEnabled: undefined,
		} as Partial<TimelineElement>;
	}

	const total = fresh.duration;
	const needed = roundMediaTime({ time: getNeededSpan({ element }) });
	const retime = element.type === "image" ? undefined : element.retime;
	const isShorter = needed > total;
	const span = isShorter ? total : needed;
	const trimStart = roundMediaTime({
		time: Math.max(
			0,
			Math.min(mediaTimeFromSeconds({ seconds: start }), total - span),
		),
	});
	return {
		...patch,
		trimStart,
		trimEnd: subMediaTime({
			a: total,
			b: addMediaTime({ a: trimStart, b: span }),
		}),
		sourceDuration: total,
		duration: isShorter
			? roundMediaTime({
					time: getTimelineDurationForSourceSpan({ sourceSpan: span, retime }),
				})
			: element.duration,
		...(element.type === "image" && { isSourceAudioEnabled: true }),
	} as Partial<TimelineElement>;
}

export function replaceMedia({
	editor,
	asset,
	start,
	...ref
}: ElementRef & {
	editor: EditorCore;
	asset: MediaAsset;
	start?: number;
}): void {
	const element = findReplaceable({ editor, ...ref });
	if (!element || !canReplaceWith({ element, asset })) return;
	const mediaId = "mediaId" in element ? element.mediaId : null;
	const patch = buildReplacement({
		element,
		asset,
		previous: editor.media.getAssets().find(({ id }) => id === mediaId),
		start,
	});
	editor.timeline.updateElements({ updates: [{ ...ref, patch }] });
	const notes = [
		(patch.duration ?? element.duration) < element.duration &&
			"The new file is shorter, so the clip is too.",
		element.type !== "audio" &&
			mediaId &&
			getUsableMatte({ cutout: element.cutout, mediaId }) &&
			"Its background has to be removed again.",
	].filter(Boolean);
	if (notes.length > 0) {
		toast.info("Media replaced", { description: notes.join(" ") });
	}
}
