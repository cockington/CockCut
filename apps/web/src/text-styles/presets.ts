import { mediaTimeFromSeconds } from "@/wasm";
import type { TextElement } from "@/timeline";
import { buildTextAnimation, getTextAnimationDefinition } from "./animations";
import {
	CAPTION_STYLE_CATEGORIES,
	CAPTION_STYLES,
	type CaptionStyleCategory,
} from "./catalog/captions";
import {
	TEXT_EFFECT_CATEGORIES,
	TEXT_EFFECTS,
	type TextEffectCategory,
} from "./catalog/effects";
import {
	TEXT_TEMPLATE_CATEGORIES,
	TEXT_TEMPLATES,
	type TextTemplateCategory,
	type TextTemplateRecipe,
} from "./catalog/templates";
import type { TextLook } from "./types";

export interface TextEffectPreset {
	type: string;
	name: string;
	category: TextEffectCategory;
	look: TextLook;
}

export interface TextTemplatePreset extends TextTemplateRecipe {
	type: string;
	category: TextTemplateCategory;
}

export interface CaptionStylePreset extends TextTemplateRecipe {
	type: string;
	category: CaptionStyleCategory;
}

export type TextElementDraft = Partial<Omit<TextElement, "type" | "id">>;

export const TEXT_EFFECT_PRESETS: TextEffectPreset[] =
	TEXT_EFFECT_CATEGORIES.flatMap(({ id: category }) =>
		Object.entries(TEXT_EFFECTS[category]).map(([type, [name, look]]) => ({
			type,
			name,
			category,
			look: { ...look, preset: type },
		})),
	);

export const TEXT_TEMPLATE_PRESETS: TextTemplatePreset[] =
	TEXT_TEMPLATE_CATEGORIES.flatMap(({ id: category }) =>
		Object.entries(TEXT_TEMPLATES[category]).map(([type, recipe]) => ({
			...recipe,
			type,
			category,
		})),
	);

export const CAPTION_STYLE_PRESETS: CaptionStylePreset[] =
	CAPTION_STYLE_CATEGORIES.flatMap(({ id: category }) =>
		Object.entries(CAPTION_STYLES[category]).map(([type, recipe]) => ({
			...recipe,
			type,
			category,
		})),
	);

const captionStyles = new Map(
	CAPTION_STYLE_PRESETS.map((entry) => [entry.type, entry]),
);

const effects = new Map(
	TEXT_EFFECT_PRESETS.map((entry) => [entry.type, entry]),
);
const templates = new Map(
	TEXT_TEMPLATE_PRESETS.map((entry) => [entry.type, entry]),
);

export const getCaptionStyle = (type: string) => captionStyles.get(type);
export const getTextEffect = (type: string) => effects.get(type);
export const getTextTemplate = (type: string) => templates.get(type);

/** Every font a template needs, the ones of single lines included. */
export function getTemplateFonts(template: TextTemplateRecipe): string[] {
	const fonts = (template.look.lines ?? []).flatMap(({ font }) => font ?? []);
	return [...new Set([template.font, ...fonts])];
}

/** Presets whose name or category contain every word of the query. */
export function searchTextPresets<
	TPreset extends { name: string; category: string },
>({
	presets,
	categories,
	query,
}: {
	presets: TPreset[];
	categories: readonly { id: string; name: string }[];
	query: string;
}): TPreset[] {
	const names = new Map(categories.map(({ id, name }) => [id, name]));
	const words = query.toLowerCase().split(/\s+/).filter(Boolean);
	return presets.filter(({ name, category }) => {
		const text = `${name} ${names.get(category)}`.toLowerCase();
		return words.every((word) => text.includes(word));
	});
}

const TEMPLATE_SECONDS = 4;

/** All that is needed to build the text; everything can be edited later. */
/** Sizes follow the height of the canvas, so tall ones need smaller texts. */
export function fitFontSize({
	fontSize,
	canvasSize: { width, height },
}: {
	fontSize: number;
	canvasSize: { width: number; height: number };
}): number {
	const fit = Math.min(1, (width / height) * 0.75);
	return Math.max(3, Math.round(fontSize * fit * 10) / 10);
}

export function buildTemplateDraft({
	template,
	canvasSize,
}: {
	template: TextTemplatePreset;
	canvasSize: { width: number; height: number };
}): TextElementDraft {
	const [x, y] = template.at ?? [0, 0];
	const { width, height } = canvasSize;
	const { in: entrance, out: exit, loop } = template;
	return {
		name: template.text.replace(/\s+/g, " "),
		duration: mediaTimeFromSeconds({ seconds: TEMPLATE_SECONDS }),
		params: {
			content: template.text,
			fontFamily: template.font,
			fontSize: fitFontSize({ fontSize: template.size, canvasSize }),
			fontWeight: template.isBold ? "bold" : "normal",
			textAlign: template.align ?? "center",
			lineHeight: template.lineHeight ?? 1.2,
			...(template.color && { color: template.color }),
			"transform.positionX": Math.round(x * width),
			"transform.positionY": Math.round(y * height),
		},
		look: { ...template.look, preset: template.type },
		...(entrance && {
			animationIn: buildTextAnimation({ side: "in", type: entrance }),
		}),
		...(exit && {
			animationOut: buildTextAnimation({ side: "out", type: exit }),
		}),
		...(loop && {
			animationLoop: buildTextAnimation({ side: "loop", type: loop }),
		}),
	};
}

/** Keys that don't exist, so that a test can catch them. */
export function findBrokenTemplateAnimations(): string[] {
	const all = [...TEXT_TEMPLATE_PRESETS, ...CAPTION_STYLE_PRESETS];
	return all.flatMap(({ type, ...template }) =>
		(["in", "out", "loop"] as const).flatMap((side) => {
			const key = template[side];
			return key && !getTextAnimationDefinition({ side, type: key })
				? [`${type} ${side}:${key}`]
				: [];
		}),
	);
}
