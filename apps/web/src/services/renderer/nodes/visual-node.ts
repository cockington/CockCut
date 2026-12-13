import { BaseNode } from "./base-node";
import type { ActiveClipAnimation, ClipAnimation } from "@/clip-animations";
import type { Grade } from "@/color/types";
import type { ActiveLook, Effect, EffectPass } from "@/effects/types";
import type { Mask } from "@/masks/types";
import type { BlendMode, Transform } from "@/rendering";
import type { RetimeConfig, VisualElement } from "@/timeline";

/**
 * Set on main-track clips. `before`/`after` are how far a transition makes the
 * clip keep rendering past its own edges, in ticks.
 */
export interface ClipPlacement {
	clipId: string;
	decoderLane: number;
	before: number;
	after: number;
}

export interface VisualNodeParams {
	placement?: ClipPlacement;
	duration: number;
	timeOffset: number;
	trimStart: number;
	trimEnd: number;
	retime?: RetimeConfig;
	transform: Transform;
	animations?: VisualElement["animations"];
	opacity: number;
	blendMode?: BlendMode;
	effects?: Effect[];
	masks?: Mask[];
	grade?: Grade;
	animationIn?: ClipAnimation;
	animationOut?: ClipAnimation;
}

export interface ResolvedVisualNodeState {
	localTime: number;
	transform: Transform;
	opacity: number;
	/** Effects with a shader of their own; they come before `effectPasses`. */
	looks: ActiveLook[];
	effectPasses: EffectPass[][];
	/** The in or out animation playing right now. */
	clipAnimation?: ActiveClipAnimation | null;
}

export interface ResolvedVisualSourceNodeState extends ResolvedVisualNodeState {
	source: CanvasImageSource;
	sourceWidth: number;
	sourceHeight: number;
	/** Timestamp of a decoded video frame. The decoder reuses its canvases, so `source` alone doesn't identify the picture. */
	sourceTimestamp?: number;
}

export abstract class VisualNode<
	Params extends VisualNodeParams = VisualNodeParams,
	Resolved extends ResolvedVisualNodeState = ResolvedVisualNodeState,
> extends BaseNode<Params, Resolved> {}
