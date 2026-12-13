import type { TransitionCategory } from "@/transitions/types";
import { type Look, resolveLook } from "../looks";
import type { AnimationSide, ClipAnimationDefinition } from "../types";

/**
 * `[name, seconds, look]`, keyed by category and then by the saved type. The
 * types are stored in projects: rename an animation, never its type.
 */
export type AnimationCatalog = Partial<
	Record<
		TransitionCategory,
		Record<string, [name: string, defaultDurationSeconds: number, look: Look]>
	>
>;

export function defineAnimations({
	side,
	catalogs,
}: {
	side: AnimationSide;
	catalogs: AnimationCatalog[];
}): ClipAnimationDefinition[] {
	return catalogs.flatMap((catalog) =>
		(Object.keys(catalog) as TransitionCategory[]).flatMap((category) =>
			Object.entries(catalog[category] ?? {}).map(
				([type, [name, defaultDurationSeconds, look]]) => ({
					type,
					side,
					name,
					category,
					keywords: look.keywords,
					defaultDurationSeconds,
					...resolveLook({ look, side }),
				}),
			),
		),
	);
}
