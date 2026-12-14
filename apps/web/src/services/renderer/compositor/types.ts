import type { Grade } from "@/color/types";
import type { BlendMode } from "@/rendering";
import type { ActiveClipAnimation } from "@/clip-animations";
import type { ActiveLook, EffectPass } from "@/effects/types";

export type FrameDescriptor = {
	width: number;
	height: number;
	clear: {
		color: [number, number, number, number];
	};
	items: FrameItemDescriptor[];
};

/** Two full frames, one per side of the cut, to blend beneath `frame.items`. */
export type FrameTransitionDescriptor = {
	type: string;
	progress: number;
	from: FrameDescriptor;
	to: FrameDescriptor;
};

/** A clip to draw on its own, animate, and leave in the texture of a layer. */
export type FrameAnimationDescriptor = ActiveClipAnimation & {
	textureId: string;
	items: CompositorItemDescriptor[];
};

/** What the compositor itself knows how to draw. */
export type CompositorItemDescriptor =
	| {
			type: "layer";
			textureId: string;
			transform: QuadTransformDescriptor;
			opacity: number;
			blendMode: BlendMode;
			effectPassGroups: EffectPass[][];
			mask: LayerMaskDescriptor | null;
	  }
	| {
			type: "sceneEffect";
			effectPassGroups: EffectPass[][];
	  };

/** Changes the colours of everything below it. */
export type SceneGradeDescriptor = {
	type: "sceneGrade";
	textureId: string;
	grade: Grade;
	seed: number;
};

/** Runs an effect on everything below it. */
export type SceneLookDescriptor = {
	type: "sceneLook";
	textureId: string;
	look: ActiveLook;
};

export type FrameItemDescriptor =
	| CompositorItemDescriptor
	| SceneGradeDescriptor
	| SceneLookDescriptor;

export type CompositorFrameDescriptor = Omit<FrameDescriptor, "items"> & {
	items: CompositorItemDescriptor[];
};

export type QuadTransformDescriptor = {
	centerX: number;
	centerY: number;
	width: number;
	height: number;
	rotationDegrees: number;
	flipX: boolean;
	flipY: boolean;
};

export type LayerMaskDescriptor = {
	textureId: string;
	feather: number;
	inverted: boolean;
};

export type TextureCanvasDrawFn = (
	ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
) => void;

/**
 * A layer texture whose pixels come from somewhere outside the renderer —
 * typically a decoded video/image frame or a sticker. Cached by reference
 * identity of the source object.
 */
export type ExternalTextureDescriptor = {
	kind: "external";
	id: string;
	source: CanvasImageSource;
	width: number;
	height: number;
	/** Timestamp of a decoded video frame. The decoder reuses its canvases, so `source` alone doesn't identify the picture. */
	sourceTimestamp?: number;
};

/**
 * A layer texture that the renderer rasterizes from scene state (color fill,
 * text layout, mask shape, blur backdrop). Cached by `contentHash`: when it
 * matches the previous frame's hash for this id, the upload is skipped
 * entirely and the persistent canvas is not even cleared.
 */
export type RenderedTextureDescriptor = {
	kind: "rendered";
	id: string;
	contentHash: string;
	width: number;
	height: number;
	/** Laid out on the whole canvas, so it grows with it when exporting. */
	isCanvasSized?: boolean;
	draw: TextureCanvasDrawFn;
};

export type TextureUploadDescriptor =
	| ExternalTextureDescriptor
	| RenderedTextureDescriptor;
