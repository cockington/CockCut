import type { ClipAnimation } from "@/clip-animations/types";
import { mediaTimeFromSeconds } from "@/wasm";
import { TEXT_ENTRANCES } from "./catalog/entrances";
import { TEXT_EXITS } from "./catalog/exits";
import { TEXT_LOOPS } from "./catalog/loops";
import type { Motion, TextAnimationSide } from "./motion";
import type { Move } from "./moves";

export const TEXT_ANIMATION_CATEGORIES = [
	{ id: "captions", name: "Captions" },
	{ id: "basic", name: "Basic" },
	{ id: "typing", name: "Typing" },
	{ id: "move", name: "Move" },
	{ id: "bounce", name: "Bounce" },
	{ id: "spin", name: "Flip & Spin" },
	{ id: "light", name: "Light" },
	{ id: "blur", name: "Blur" },
	{ id: "glitch", name: "Glitch" },
	{ id: "wave", name: "Wave" },
	{ id: "effects", name: "Effects" },
] as const;

export type TextAnimationCategory =
	(typeof TEXT_ANIMATION_CATEGORIES)[number]["id"];

/**
 * `[name, seconds, ...moves]`, keyed by category and then by the saved type.
 * The types are stored in projects: rename an animation, never its type.
 */
export type TextAnimationCatalog = Partial<
	Record<
		TextAnimationCategory,
		Record<string, [name: string, seconds: number, ...moves: Move[]]>
	>
>;

export interface TextAnimationDefinition extends Omit<Move, "motions"> {
	/** Unique per side only. */
	type: string;
	side: TextAnimationSide;
	name: string;
	category: TextAnimationCategory;
	/** For loops, how long one cycle takes. */
	defaultDurationSeconds: number;
	motions: Motion[];
}

function define({
	side,
	catalog,
}: {
	side: TextAnimationSide;
	catalog: TextAnimationCatalog;
}): TextAnimationDefinition[] {
	return TEXT_ANIMATION_CATEGORIES.flatMap(({ id: category }) =>
		Object.entries(catalog[category] ?? {}).map(
			([type, [name, defaultDurationSeconds, ...moves]]) => {
				const { shine, particles, overlay }: Move = Object.assign({}, ...moves);
				return {
					type,
					side,
					name,
					category,
					defaultDurationSeconds,
					motions: moves.flatMap((move) => move.motions ?? []),
					shine,
					particles,
					overlay,
				};
			},
		),
	);
}

export const TEXT_ANIMATIONS: Record<
	TextAnimationSide,
	TextAnimationDefinition[]
> = {
	in: define({ side: "in", catalog: TEXT_ENTRANCES }),
	out: define({ side: "out", catalog: TEXT_EXITS }),
	loop: define({ side: "loop", catalog: TEXT_LOOPS }),
};

const animationsByType = {
	in: new Map(TEXT_ANIMATIONS.in.map((entry) => [entry.type, entry])),
	out: new Map(TEXT_ANIMATIONS.out.map((entry) => [entry.type, entry])),
	loop: new Map(TEXT_ANIMATIONS.loop.map((entry) => [entry.type, entry])),
};

const categoryNames = new Map(
	TEXT_ANIMATION_CATEGORIES.map(({ id, name }) => [id, name]),
);

/** Animations whose name or category contain every word of the query. */
export function searchTextAnimations({
	side,
	query,
}: {
	side: TextAnimationSide;
	query: string;
}): TextAnimationDefinition[] {
	const words = query.toLowerCase().split(/\s+/).filter(Boolean);
	return TEXT_ANIMATIONS[side].filter(({ name, category }) => {
		const text = `${name} ${categoryNames.get(category)}`.toLowerCase();
		return words.every((word) => text.includes(word));
	});
}

export function getTextAnimationDefinition({
	side,
	type,
}: {
	side: TextAnimationSide;
	type: string;
}): TextAnimationDefinition | undefined {
	return animationsByType[side].get(type);
}

export function buildTextAnimation({
	side,
	type,
}: {
	side: TextAnimationSide;
	type: string;
}): ClipAnimation {
	const definition = getTextAnimationDefinition({ side, type });
	if (!definition) throw new Error(`Unknown ${side} text animation '${type}'`);
	return {
		type,
		duration: mediaTimeFromSeconds({
			seconds: definition.defaultDurationSeconds,
		}),
	};
}
