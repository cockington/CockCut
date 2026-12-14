import type { AnimationSide } from "@/clip-animations/types";
import type { TextAnimationSide } from "@/text-styles/motion";
import type { MaskableElement, VisualElement } from "./types";
import type { ParamValues } from "@/params";

interface BaseDragData {
	id: string;
	name: string;
}

export interface MediaDragData extends BaseDragData {
	type: "media";
	mediaType: "image" | "video" | "audio";
	targetElementTypes?: MaskableElement["type"][];
}

/** A sound of the library, which is only made once it's dropped. */
export interface SoundDragData extends BaseDragData {
	type: "sound";
	seconds: number;
}

export interface TextDragData extends BaseDragData {
	type: "text";
	content: string;
	/** A ready-made text, whose content is only for show here. */
	templateType?: string;
}

export interface StickerDragData extends BaseDragData {
	type: "sticker";
	stickerId: string;
}

export interface GraphicDragData extends BaseDragData {
	type: "graphic";
	definitionId: string;
	params: Partial<ParamValues>;
}

export interface EffectDragData extends BaseDragData {
	type: "effect";
	effectType: string;
	/** A color filter, which goes into the grade of a clip or its own layer. */
	filterType?: string;
	targetElementTypes: VisualElement["type"][];
}

export interface TransitionDragData extends BaseDragData {
	type: "transition";
	transitionType: string;
}

export interface AnimationDragData extends BaseDragData {
	type: "animation";
	side: AnimationSide;
	animationType: string;
}

export interface TextEffectDragData extends BaseDragData {
	type: "text-effect";
	effectType: string;
}

export interface TextAnimationDragData extends BaseDragData {
	type: "text-animation";
	side: TextAnimationSide;
	animationType: string;
}

export type TimelineDragData =
	| MediaDragData
	| SoundDragData
	| TextDragData
	| StickerDragData
	| GraphicDragData
	| EffectDragData
	| TransitionDragData
	| AnimationDragData
	| TextEffectDragData
	| TextAnimationDragData;
