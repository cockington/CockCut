import { TRANSITION_CATEGORIES } from "@/transitions/definitions";
import { mediaTimeFromSeconds } from "@/wasm";
import { defineAnimations } from "./catalog/define";
import { INTRO_ANIMATIONS } from "./catalog/intro";
import { OUTRO_ANIMATIONS } from "./catalog/outro";
import { SHARED_ANIMATIONS } from "./catalog/shared";
import type {
	AnimationSide,
	ClipAnimation,
	ClipAnimationDefinition,
} from "./types";

export const CLIP_ANIMATIONS: Record<AnimationSide, ClipAnimationDefinition[]> =
	{
		in: defineAnimations({
			side: "in",
			catalogs: [SHARED_ANIMATIONS, INTRO_ANIMATIONS],
		}),
		out: defineAnimations({
			side: "out",
			catalogs: [SHARED_ANIMATIONS, OUTRO_ANIMATIONS],
		}),
	};

const categoryNames = new Map(
	TRANSITION_CATEGORIES.map(({ id, name }) => [id, name]),
);

const animationsByType = {
	in: new Map(CLIP_ANIMATIONS.in.map((entry) => [entry.type, entry])),
	out: new Map(CLIP_ANIMATIONS.out.map((entry) => [entry.type, entry])),
};

/** Animations whose name, category or keywords contain every word of the query. */
export function searchClipAnimations({
	side,
	query,
}: {
	side: AnimationSide;
	query: string;
}): ClipAnimationDefinition[] {
	const words = query.toLowerCase().split(/\s+/).filter(Boolean);
	return CLIP_ANIMATIONS[side].filter(({ name, keywords, category }) => {
		const text = [name, categoryNames.get(category), ...keywords]
			.join(" ")
			.toLowerCase();
		return words.every((word) => text.includes(word));
	});
}

export function getClipAnimationDefinition({
	side,
	type,
}: {
	side: AnimationSide;
	type: string;
}): ClipAnimationDefinition | undefined {
	return animationsByType[side].get(type);
}

export function buildClipAnimation({
	side,
	type,
}: {
	side: AnimationSide;
	type: string;
}): ClipAnimation {
	const definition = getClipAnimationDefinition({ side, type });
	if (!definition) throw new Error(`Unknown ${side} animation '${type}'`);
	return {
		type,
		duration: mediaTimeFromSeconds({
			seconds: definition.defaultDurationSeconds,
		}),
	};
}
