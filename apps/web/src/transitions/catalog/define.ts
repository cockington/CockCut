import type { TransitionCategory, TransitionDefinition } from "../types";

/** `[name, seconds, search words, shader]`, keyed by the saved type. */
export type CatalogEntry = [
	name: string,
	defaultDurationSeconds: number,
	keywords: string,
	shader: string,
];

/** The keys are stored in projects: rename a transition, never its key. */
export function defineTransitions({
	category,
	entries,
}: {
	category: TransitionCategory;
	entries: Record<string, CatalogEntry>;
}): TransitionDefinition[] {
	return Object.entries(entries).map(
		([type, [name, defaultDurationSeconds, keywords, shader]]) => ({
			type,
			name,
			category,
			keywords: keywords.split(" "),
			defaultDurationSeconds,
			shader,
		}),
	);
}
