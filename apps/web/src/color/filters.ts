import { FILM_FILTERS } from "./catalog/film";
import { FOOD_FILTERS } from "./catalog/food";
import { HOLIDAY_FILTERS } from "./catalog/holiday";
import { MONO_FILTERS } from "./catalog/mono";
import { MOOD_FILTERS } from "./catalog/mood";
import { MOVIES_FILTERS } from "./catalog/movies";
import { NATURAL_FILTERS } from "./catalog/natural";
import { NIGHT_FILTERS } from "./catalog/night";
import { PORTRAIT_FILTERS } from "./catalog/portrait";
import { QUALITY_FILTERS } from "./catalog/quality";
import { RETRO_FILTERS } from "./catalog/retro";
import { SCENERY_FILTERS } from "./catalog/scenery";
import { STYLE_FILTERS } from "./catalog/style";
import type { FilterRecipe } from "./types";

export interface FilterPreset {
	/** Stored in projects, so never rename one. */
	type: string;
	name: string;
	recipe: FilterRecipe;
}

const CATALOG = [
	{ id: "natural", name: "Natural", filters: NATURAL_FILTERS },
	{ id: "portrait", name: "Portrait", filters: PORTRAIT_FILTERS },
	{ id: "film", name: "Film", filters: FILM_FILTERS },
	{ id: "retro", name: "Retro", filters: RETRO_FILTERS },
	{ id: "movies", name: "Movies", filters: MOVIES_FILTERS },
	{ id: "scenery", name: "Scenery", filters: SCENERY_FILTERS },
	{ id: "food", name: "Food", filters: FOOD_FILTERS },
	{ id: "night", name: "Night", filters: NIGHT_FILTERS },
	{ id: "mood", name: "Mood", filters: MOOD_FILTERS },
	{ id: "mono", name: "B&W", filters: MONO_FILTERS },
	{ id: "holiday", name: "Holiday", filters: HOLIDAY_FILTERS },
	{ id: "style", name: "Style", filters: STYLE_FILTERS },
	{ id: "quality", name: "Quality", filters: QUALITY_FILTERS },
] as const;

export type FilterCategory = (typeof CATALOG)[number]["id"];

export interface FilterDefinition extends FilterPreset {
	category: FilterCategory;
}

export const FILTER_CATEGORIES = CATALOG.map(({ id, name }) => ({ id, name }));

export const FILTERS: FilterDefinition[] = CATALOG.flatMap(({ id, filters }) =>
	filters.map((filter) => ({ ...filter, category: id })),
);

const filtersByType = new Map(FILTERS.map((filter) => [filter.type, filter]));

export function getFilter({
	type,
}: {
	type: string;
}): FilterDefinition | undefined {
	return filtersByType.get(type);
}

/** Filters whose name or category contain every word of the query. */
export function searchFilters({
	query,
}: {
	query: string;
}): FilterDefinition[] {
	const names = new Map(FILTER_CATEGORIES.map(({ id, name }) => [id, name]));
	const words = query.toLowerCase().split(/\s+/).filter(Boolean);
	return FILTERS.filter(({ name, category }) => {
		const text = `${name} ${names.get(category)}`.toLowerCase();
		return words.every((word) => text.includes(word));
	});
}
