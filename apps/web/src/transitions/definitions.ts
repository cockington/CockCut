import { mediaTimeFromSeconds } from "@/wasm";
import { BASIC_TRANSITIONS } from "./catalog/basic";
import { BLUR_TRANSITIONS } from "./catalog/blur";
import { CAMERA_TRANSITIONS } from "./catalog/camera";
import { DISTORTION_TRANSITIONS } from "./catalog/distortion";
import { EFFECTS_TRANSITIONS } from "./catalog/effects";
import { FUN_TRANSITIONS } from "./catalog/fun";
import { GLITCH_TRANSITIONS } from "./catalog/glitch";
import { LIGHT_TRANSITIONS } from "./catalog/light";
import { MASK_TRANSITIONS } from "./catalog/mask";
import { SLIDE_TRANSITIONS } from "./catalog/slide";
import { SPACE_TRANSITIONS } from "./catalog/space";
import { SPLIT_TRANSITIONS } from "./catalog/split";
import { ORIGINAL_TRANSITIONS } from "./catalog/originals";
import type {
	ElementTransition,
	TransitionCategory,
	TransitionDefinition,
} from "./types";

export const TRANSITION_CATEGORIES: { id: TransitionCategory; name: string }[] =
	[
		{ id: "basic", name: "Basic" },
		{ id: "camera", name: "Camera" },
		{ id: "blur", name: "Blur" },
		{ id: "light", name: "Light" },
		{ id: "glitch", name: "Glitch" },
		{ id: "distortion", name: "Distortion" },
		{ id: "slide", name: "Slide" },
		{ id: "split", name: "Split" },
		{ id: "space", name: "3D" },
		{ id: "mask", name: "Mask" },
		{ id: "effects", name: "Effects" },
		{ id: "fun", name: "Fun" },
	];

export const TRANSITIONS: TransitionDefinition[] = [
	...ORIGINAL_TRANSITIONS,
	...BASIC_TRANSITIONS,
	...CAMERA_TRANSITIONS,
	...BLUR_TRANSITIONS,
	...LIGHT_TRANSITIONS,
	...GLITCH_TRANSITIONS,
	...DISTORTION_TRANSITIONS,
	...SLIDE_TRANSITIONS,
	...SPLIT_TRANSITIONS,
	...SPACE_TRANSITIONS,
	...MASK_TRANSITIONS,
	...EFFECTS_TRANSITIONS,
	...FUN_TRANSITIONS,
];

const transitionsByType = new Map(
	TRANSITIONS.map((definition) => [definition.type, definition]),
);

/** Transitions whose name or keywords contain every word of the query. */
export function searchTransitions({
	query,
}: {
	query: string;
}): TransitionDefinition[] {
	const words = query.toLowerCase().split(/\s+/).filter(Boolean);
	return TRANSITIONS.filter(({ name, keywords }) => {
		const text = [name, ...keywords].join(" ").toLowerCase();
		return words.every((word) => text.includes(word));
	});
}

export function getTransitionDefinition({
	type,
}: {
	type: string;
}): TransitionDefinition | undefined {
	return transitionsByType.get(type);
}

export function buildTransition({ type }: { type: string }): ElementTransition {
	const definition = getTransitionDefinition({ type });
	if (!definition) throw new Error(`Unknown transition '${type}'`);
	return {
		type,
		duration: mediaTimeFromSeconds({
			seconds: definition.defaultDurationSeconds,
		}),
	};
}
