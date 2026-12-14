import { clampAnimationsToDuration, cloneAnimations } from "@/animation";
import {
	buildEffectParamPath,
	parseEffectParamPath,
} from "@/animation/effect-param-channel";
import type { ElementAnimations } from "@/animation/types";
import { GRADE_LAYER_TYPE, hasGrade } from "@/color/grade";
import { TracksSnapshotCommand } from "@/commands/timeline/tracks-snapshot";
import type { EditorCore } from "@/core";
import { cleanCutout } from "@/cutout/settings";
import { frameRateToFloat } from "@/fps/utils";
import type { ParamValues } from "@/params";
import { getVisiblePoints } from "@/retime/curve";
import { changeSpeed, getSourceSpan } from "@/speed/change-speed";
import {
	findTrackInSceneTracks,
	updateElementInSceneTracks,
} from "@/timeline/track-element-update";
import type {
	CreateTimelineElement,
	ElementRef,
	ElementType,
	RetimeConfig,
	SceneTracks,
	TimelineElement,
} from "@/timeline/types";
import { generateUUID } from "@/utils/id";
import { type MediaTime, roundMediaTime, TICKS_PER_SECOND } from "@/wasm";

type Source = CreateTimelineElement | TimelineElement;

const PICTURES: ElementType[] = ["video", "image"];
const VISUALS: ElementType[] = [...PICTURES, "text", "sticker", "graphic"];

/** The parts of a clip that can go to another one, in the order shown. */
const ATTRIBUTES = {
	adjust: { label: "Adjustments and filter", types: [...PICTURES, "effect"] },
	effects: { label: "Effects", types: VISUALS },
	animations: { label: "In and out animations", types: [...PICTURES, "text"] },
	textStyle: { label: "Text style", types: ["text"] },
	blending: { label: "Opacity and blending", types: VISUALS },
	masks: { label: "Masks", types: [...PICTURES, "graphic"] },
	cutout: { label: "Green screen and outline", types: PICTURES },
	sound: { label: "Volume and sound", types: ["video", "audio"] },
	crop: { label: "Crop", types: PICTURES },
	transform: { label: "Position, size and rotation", types: VISUALS },
	speed: { label: "Speed", types: ["video", "audio"] },
} satisfies Record<string, { label: string; types: ElementType[] }>;

export type AttributeKey = keyof typeof ATTRIBUTES;

const ATTRIBUTE_KEYS = Object.keys(ATTRIBUTES) as AttributeKey[];

/** These move or cut clips, so they're only pasted when asked for. */
export const OFF_AT_FIRST: readonly AttributeKey[] = [
	"crop",
	"transform",
	"speed",
];

/** Which parameters belong to what. The content of a text belongs to none. */
function getParamOwner(key: string): AttributeKey | null {
	if (key.startsWith("transform.")) return "transform";
	if (key === "opacity" || key === "blendMode") return "blending";
	if (key === "volume" || key === "muted") return "sound";
	if (key === "content") return null;
	return "textStyle";
}

const getAnimationOwner = (path: string): AttributeKey | null =>
	parseEffectParamPath({ propertyPath: path })
		? "effects"
		: getParamOwner(path);

const supports = (element: Source, key: AttributeKey): boolean =>
	(ATTRIBUTES[key].types as ElementType[]).includes(element.type) &&
	// An effect on a track of its own has no adjustments.
	(element.type !== "effect" || element.effectType === GRADE_LAYER_TYPE);

/** Whether a clip has something of this to give. */
function has(element: Source, key: AttributeKey): boolean {
	if (!supports(element, key)) return false;
	const { params } = element;
	const isAnimated = Object.keys(element.animations ?? {}).some(
		(path) => getAnimationOwner(path) === key,
	);
	if (isAnimated) return true;
	switch (key) {
		case "adjust":
			return "grade" in element && hasGrade(element.grade);
		case "effects":
			return "effects" in element && Boolean(element.effects?.length);
		case "animations":
			return Boolean(
				("animationIn" in element && element.animationIn) ||
				("animationOut" in element && element.animationOut) ||
				("animationLoop" in element && element.animationLoop),
			);
		case "blending":
			return (
				(params.opacity ?? 1) !== 1 ||
				(params.blendMode ?? "normal") !== "normal"
			);
		case "masks":
			return "masks" in element && Boolean(element.masks?.length);
		case "cutout":
			return (
				"cutout" in element &&
				Boolean(element.cutout?.key || element.cutout?.outline)
			);
		case "sound":
			return (
				(params.volume ?? 0) !== 0 ||
				params.muted === true ||
				("sound" in element && element.sound !== undefined)
			);
		case "crop":
			return "crop" in element && element.crop !== undefined;
		case "speed":
			return "retime" in element && element.retime !== undefined;
		case "textStyle":
		case "transform":
			return true;
	}
}

/** What was found or painted is about one picture; the rest fits any. */
function getSharedCutout({ cutout }: Source & { cutout?: unknown }) {
	if (!cutout) return undefined;
	const shared = { ...cutout, matte: undefined, strokes: undefined };
	return cleanCutout(shared);
}

/** What the copied clip has that at least one of the others can take. */
export function listAttributes({
	source,
	targets,
}: {
	source: Source;
	targets: TimelineElement[];
}): { key: AttributeKey; label: string }[] {
	return ATTRIBUTE_KEYS.filter(
		(key) =>
			has(source, key) && targets.some((target) => supports(target, key)),
	).map((key) => ({ key, label: ATTRIBUTES[key].label }));
}

/** The animations of `source` for what is pasted, and the clip's own others. */
function mergeAnimations({
	source,
	target,
	owners,
	effectIds,
}: {
	source: Source;
	target: TimelineElement;
	owners: Set<AttributeKey>;
	/** The new ids of the pasted effects. */
	effectIds: Map<string, string>;
}): ElementAnimations | undefined {
	const isPasted = (path: string) => {
		const owner = getAnimationOwner(path);
		return owner !== null && owners.has(owner);
	};
	const own = Object.entries(target.animations ?? {}).filter(
		([path]) => !isPasted(path),
	);
	const copied = cloneAnimations({
		animations: source.animations,
		shouldRegenerateKeyframeIds: true,
	});
	const pasted = Object.entries(copied ?? {}).flatMap(([path, channel]) => {
		if (!isPasted(path)) return [];
		const effect = parseEffectParamPath({ propertyPath: path });
		if (!effect) return [[path, channel] as const];
		const effectId = effectIds.get(effect.effectId);
		return effectId
			? [[buildEffectParamPath({ ...effect, effectId }), channel] as const]
			: [];
	});
	const merged = Object.fromEntries([...own, ...pasted]);
	return Object.keys(merged).length > 0
		? clampAnimationsToDuration({
				animations: merged,
				duration: target.duration,
			})
		: undefined;
}

function pasteLook({
	source,
	target,
	keys,
}: {
	source: Source;
	target: TimelineElement;
	keys: AttributeKey[];
}): TimelineElement {
	const owners = new Set(keys);
	const patch: Record<string, unknown> = {};
	const copy = (...fields: string[]) => {
		for (const field of fields) {
			patch[field] = (source as unknown as Record<string, unknown>)[field];
		}
	};
	const effectIds = new Map<string, string>();

	const params: ParamValues = { ...target.params };
	for (const [key, value] of Object.entries(source.params)) {
		const owner = getParamOwner(key);
		if (owner && owners.has(owner)) params[key] = value;
	}
	if (owners.has("adjust")) copy("grade");
	if (owners.has("crop")) copy("crop");
	if (owners.has("sound")) copy("sound");
	if (owners.has("textStyle")) copy("look");
	if (owners.has("animations")) {
		copy("animationIn", "animationOut");
		if (source.type === "text" && target.type === "text") copy("animationLoop");
	}
	if (owners.has("effects") && "effects" in source) {
		patch.effects = source.effects?.map((effect) => {
			const id = generateUUID();
			effectIds.set(effect.id, id);
			return { ...effect, id };
		});
	}
	if (owners.has("masks") && "masks" in source) {
		patch.masks = source.masks?.map((mask) => ({
			...mask,
			id: generateUUID(),
		}));
	}
	if (owners.has("cutout") && "cutout" in target) {
		patch.cutout = cleanCutout({
			matte: target.cutout?.matte,
			strokes: target.cutout?.strokes,
			...withoutEmpty(getSharedCutout(source)),
		});
	} else if (owners.has("cutout")) {
		patch.cutout = getSharedCutout(source);
	}
	return {
		...target,
		...patch,
		params,
		animations: mergeAnimations({ source, target, owners, effectIds }),
	} as TimelineElement;
}

const withoutEmpty = <T extends object>(value: T | undefined): Partial<T> =>
	Object.fromEntries(
		Object.entries(value ?? {}).filter(([, entry]) => entry !== undefined),
	) as Partial<T>;

/** The same speed, with a curve stretched over what the other clip plays. */
function fitRetime({
	source,
	target,
}: {
	source: Source;
	target: TimelineElement;
}): RetimeConfig | undefined {
	if (source.type !== "video" && source.type !== "audio") return undefined;
	if (target.type !== "video" && target.type !== "audio") return undefined;
	const { retime } = source;
	if (!retime) return undefined;
	const fitted: RetimeConfig = { ...retime };
	// Sound has no pictures to fill in.
	if (target.type === "audio") delete fitted.smoothing;
	if (retime.curve) {
		fitted.curve = {
			points: getVisiblePoints({
				curve: retime.curve,
				sourceSpan: getSourceSpan({ element: source as never }),
			}),
			span: getSourceSpan({ element: target }),
			offset: 0,
		};
	}
	return fitted;
}

/** Gives clips what another one has, and leaves the rest of them alone. */
export function pasteAttributes({
	tracks,
	source,
	targets,
	keys,
	minDuration,
	closeGaps,
}: {
	tracks: SceneTracks;
	source: Source;
	targets: ElementRef[];
	keys: AttributeKey[];
	minDuration: MediaTime;
	closeGaps: boolean;
}): SceneTracks {
	let result = tracks;
	for (const ref of targets) {
		const find = () =>
			findTrackInSceneTracks({
				tracks: result,
				trackId: ref.trackId,
			})?.elements.find(({ id }) => id === ref.elementId);
		const target = find();
		if (!target) continue;
		const wanted = keys.filter(
			(key) => has(source, key) && supports(target, key),
		);
		if (wanted.length === 0) continue;
		// First, so that keyframes are cut to the new length.
		if (wanted.includes("speed")) {
			result = changeSpeed({
				tracks: result,
				...ref,
				retime: fitRetime({ source, target }),
				minDuration,
				closeGaps,
			});
		}
		result = updateElementInSceneTracks({
			tracks: result,
			...ref,
			update: (element) => pasteLook({ source, target: element, keys: wanted }),
		});
	}
	return result;
}

/** The copied clip that gives its attributes: the first one that was picked. */
export function getCopiedClip({
	editor,
}: {
	editor: EditorCore;
}): CreateTimelineElement | null {
	const entry = editor.clipboard.getEntry();
	return entry?.type === "elements" ? (entry.items[0]?.element ?? null) : null;
}

export function listForSelection({ editor }: { editor: EditorCore }) {
	const source = getCopiedClip({ editor });
	if (!source) return [];
	return listAttributes({
		source,
		targets: editor.timeline
			.getElementsWithTracks({
				elements: editor.selection.getSelectedElements(),
			})
			.map(({ element }) => element),
	});
}

export const canPasteAttributes = ({
	editor,
}: {
	editor: EditorCore;
}): boolean => listForSelection({ editor }).length > 0;

export function applyAttributes({
	editor,
	keys,
}: {
	editor: EditorCore;
	keys: AttributeKey[];
}): void {
	const source = getCopiedClip({ editor });
	if (!source || keys.length === 0) return;
	const before = editor.scenes.getActiveScene().tracks;
	const { fps } = editor.project.getActive().settings;
	const after = pasteAttributes({
		tracks: before,
		source,
		targets: editor.selection.getSelectedElements(),
		keys,
		minDuration: roundMediaTime({
			time: TICKS_PER_SECOND / frameRateToFloat(fps),
		}),
		closeGaps: !editor.command.isRippleEnabled,
	});
	if (after === before) return;
	editor.command.execute({
		command: new TracksSnapshotCommand({ before, after }),
	});
}
