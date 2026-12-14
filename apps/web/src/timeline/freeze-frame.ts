import { toast } from "sonner";
import { resolveEffectParamsAtTime } from "@/animation/effect-param-channel";
import { resolveOpacityAtTime } from "@/animation/values";
import { BatchCommand } from "@/commands/batch-command";
import { InsertBetweenCommand } from "@/commands/timeline/element/insert-between";
import { SplitElementsCommand } from "@/commands/timeline/element/split-elements";
import type { EditorCore } from "@/core";
import { findCuttable, saveMatte } from "@/cutout/job";
import { getMatteTime, getUsableMatte } from "@/cutout/settings";
import { getSourcePicture, readPicture } from "@/cutout/source-picture";
import type { CutoutMatte } from "@/cutout/types";
import { processMediaAssets } from "@/media/processing";
import type { MediaAsset } from "@/media/types";
import { buildTransformFromParams, readOpacityFromParams } from "@/rendering";
import { resolveTransformAtTime } from "@/rendering/animation-values";
import { getClipSourceTicks } from "@/services/renderer/resolve";
import { generateUUID } from "@/utils/id";
import { type MediaTime, mediaTimeFromSeconds, TICKS_PER_SECOND } from "@/wasm";
import { buildElementFromMedia } from "./element-utils";
import type {
	ElementRef,
	ImageElement,
	SceneTracks,
	VideoElement,
} from "./types";
import { getVideoTracks } from "./video-tracks";

export const FREEZE_SECONDS = 3;

let isFreezing = false;

/** The files made so far, so that freezing again after an undo adds no copies. */
const made = new Map<string, string>();

/** The file made before from this moment of another, or a new one. */
async function makeOnce({
	editor,
	sourceId,
	element,
	clipTime,
	make,
}: {
	editor: EditorCore;
	sourceId: string;
	element: VideoElement;
	clipTime: number;
	make: () => Promise<MediaAsset | null>;
}): Promise<MediaAsset | null> {
	const ticks = Math.round(getClipSourceTicks({ ...element, clipTime }));
	const key = `${sourceId}:${ticks}`;
	const known = editor.media.getAssets().find(({ id }) => id === made.get(key));
	if (known) return known;
	const asset = await make();
	if (asset) made.set(key, asset.id);
	return asset;
}

/**
 * The video at the playhead: the selected one, or else the lowest. At its very
 * end a clip holds its last frame, unless another begins there.
 */
export function findFreezable({
	tracks,
	time,
	selected,
}: {
	tracks: SceneTracks;
	time: number;
	selected: ElementRef[];
}): { ref: ElementRef; element: VideoElement } | null {
	const clips = getVideoTracks({ tracks }).flatMap((track) =>
		track.elements.flatMap((element) =>
			element.type === "video"
				? [{ ref: { trackId: track.id, elementId: element.id }, element }]
				: [],
		),
	);
	const isSelected = (id: string) =>
		selected.some(({ elementId }) => elementId === id);
	const isOn = ({ startTime, duration }: VideoElement) =>
		time >= startTime && time < startTime + duration;
	const endsHere = ({ startTime, duration }: VideoElement) =>
		time === startTime + duration;
	return (
		clips.find(
			({ element }) =>
				isSelected(element.id) && (isOn(element) || endsHere(element)),
		) ??
		clips.find(({ element }) => !element.hidden && isOn(element)) ??
		clips.find(({ element }) => !element.hidden && endsHere(element)) ??
		null
	);
}

/** A photo that looks the way the clip does at one moment. */
export function buildFrozenElement({
	element,
	mediaId,
	matte,
	clipTime,
	startTime,
}: {
	element: VideoElement;
	mediaId: string;
	matte: CutoutMatte | undefined;
	clipTime: number;
	startTime: MediaTime;
}): ImageElement {
	const { animations, params } = element;
	const still = buildElementFromMedia({
		mediaId,
		mediaType: "image",
		name: `${element.name} (frozen)`,
		duration: mediaTimeFromSeconds({ seconds: FREEZE_SECONDS }),
		startTime,
	}) as Omit<ImageElement, "id">;
	const transform = resolveTransformAtTime({
		baseTransform: buildTransformFromParams({ params }),
		animations,
		localTime: clipTime,
	});
	return {
		...still,
		id: generateUUID(),
		hidden: element.hidden,
		params: {
			...still.params,
			...(params.blendMode !== undefined && { blendMode: params.blendMode }),
			"transform.positionX": transform.position.x,
			"transform.positionY": transform.position.y,
			"transform.scaleX": transform.scaleX,
			"transform.scaleY": transform.scaleY,
			"transform.rotate": transform.rotate,
			opacity: resolveOpacityAtTime({
				baseOpacity: readOpacityFromParams({ params }),
				animations,
				localTime: clipTime,
			}),
		},
		crop: element.crop,
		effects: element.effects?.map((effect) => ({
			...effect,
			id: generateUUID(),
			params: resolveEffectParamsAtTime({
				effectId: effect.id,
				params: effect.params,
				animations,
				localTime: clipTime,
			}),
		})),
		masks: element.masks,
		grade: element.grade,
		cutout: element.cutout && { ...element.cutout, matte },
	};
}

async function toPng(picture: OffscreenCanvas): Promise<Blob> {
	return picture.convertToBlob({ type: "image/png" });
}

/** The moment of the matte that goes with the frozen picture. */
async function freezeMatte({
	editor,
	projectId,
	element,
	clipTime,
	mediaId,
}: {
	editor: EditorCore;
	projectId: string;
	element: VideoElement;
	clipTime: number;
	mediaId: string;
}): Promise<CutoutMatte | undefined> {
	const matte = getUsableMatte(element);
	const asset = editor.media
		.getAssets()
		.find(({ id }) => id === matte?.assetId);
	if (!matte || !asset) return undefined;
	const saved = await makeOnce({
		editor,
		sourceId: asset.id,
		element,
		clipTime,
		make: async () => {
			const picture = await readPicture({
				asset,
				seconds: getMatteTime({
					seconds:
						getClipSourceTicks({ ...element, clipTime }) / TICKS_PER_SECOND,
					start: matte.start / TICKS_PER_SECOND,
					end: matte.end / TICKS_PER_SECOND,
				}),
				maxSide: Number.POSITIVE_INFINITY,
			});
			return (
				picture &&
				saveMatte({
					editor,
					projectId,
					source: picture,
					blob: await toPng(picture),
				})
			);
		},
	});
	return saved
		? { model: matte.model, assetId: saved.id, mediaId, start: 0, end: 0 }
		: undefined;
}

/** Stops the video at the playhead for a while; the rest of it goes on after. */
export async function freezeFrame({
	editor,
}: {
	editor: EditorCore;
}): Promise<void> {
	if (isFreezing) return;
	const time = editor.playback.getCurrentTime();
	const found = findFreezable({
		tracks: editor.scenes.getActiveScene().tracks,
		time,
		selected: editor.selection.getSelectedElements(),
	});
	if (!found) {
		toast.info("Put the playhead on a video to freeze a frame");
		return;
	}
	const { ref, element } = found;
	const clipTime = Math.min(element.duration - 1, time - element.startTime);
	const projectId = editor.project.getActive().metadata.id;
	const isStillHere = () =>
		editor.project.getActiveOrNull()?.metadata.id === projectId &&
		findCuttable({ editor, ...ref }) === element;
	isFreezing = true;
	try {
		const asset = await makeOnce({
			editor,
			sourceId: element.mediaId,
			element,
			clipTime,
			make: async () => {
				const picture = await getSourcePicture({
					editor,
					element,
					clipTime,
					maxSide: Number.POSITIVE_INFINITY,
				});
				if (!picture) throw new Error("The video has no picture there");
				const name = element.name.replace(/\.[^.]+$/, "");
				const [processed] = await processMediaAssets({
					files: [
						new File([await toPng(picture)], `${name} (frozen).png`, {
							type: "image/png",
						}),
					],
				});
				if (!processed || !isStillHere()) return null;
				return editor.media.addMediaAsset({ projectId, asset: processed });
			},
		});
		if (!asset) return;
		const matte = await freezeMatte({
			editor,
			projectId,
			element,
			clipTime,
			mediaId: asset.id,
		});
		if (!isStillHere()) {
			toast.info("The clip changed meanwhile", {
				description: "The frozen frame is in Media.",
			});
			return;
		}
		editor.command.execute({
			command: new BatchCommand([
				new SplitElementsCommand({ elements: [ref], splitTime: time }),
				new InsertBetweenCommand({
					trackId: ref.trackId,
					element: buildFrozenElement({
						element,
						mediaId: asset.id,
						matte,
						clipTime,
						startTime: time,
					}),
				}),
			]),
		});
	} catch (error) {
		console.error("Freezing a frame failed:", error);
		toast.error("Couldn't freeze this frame", {
			description: error instanceof Error ? error.message : undefined,
		});
	} finally {
		isFreezing = false;
	}
}
