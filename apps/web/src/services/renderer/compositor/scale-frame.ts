import type {
	CompositorItemDescriptor,
	FrameAnimationDescriptor,
	FrameDescriptor,
	FrameItemDescriptor,
	FrameTransitionDescriptor,
	TextureUploadDescriptor,
} from "./types";

export type FrameScale = {
	x: number;
	y: number;
	/** Size of the picture that comes out. */
	width: number;
	height: number;
};

type SceneFrame = {
	frame: FrameDescriptor;
	textures: TextureUploadDescriptor[];
	transition: FrameTransitionDescriptor | null;
	animations: FrameAnimationDescriptor[];
};

/**
 * Scenes are laid out in the project's pixels. To export at another size, what
 * was laid out is scaled before anything is drawn, so text and edges come out
 * as sharp as the new size allows.
 */
export function scaleSceneFrame({
	scene: { frame, textures, transition, animations },
	scale,
}: {
	scene: SceneFrame;
	scale: FrameScale;
}): SceneFrame {
	return {
		frame: scaleFrame({ frame, scale }),
		textures: textures.map((texture) => scaleTexture({ texture, scale })),
		transition: transition && {
			...transition,
			from: scaleFrame({ frame: transition.from, scale }),
			to: scaleFrame({ frame: transition.to, scale }),
		},
		animations: animations.map((animation) => ({
			...animation,
			items: animation.items.map((item) => scaleItem({ item, scale })),
		})),
	};
}

function scaleFrame({
	frame,
	scale,
}: {
	frame: FrameDescriptor;
	scale: FrameScale;
}): FrameDescriptor {
	return {
		...frame,
		width: scale.width,
		height: scale.height,
		items: frame.items.map((item) => scaleItem({ item, scale })),
	};
}

function scaleItem<
	Item extends FrameItemDescriptor | CompositorItemDescriptor,
>({ item, scale }: { item: Item; scale: FrameScale }): Item {
	if (item.type !== "layer") return item;
	const { transform, mask } = item;
	return {
		...item,
		transform: {
			...transform,
			centerX: transform.centerX * scale.x,
			centerY: transform.centerY * scale.y,
			width: transform.width * scale.x,
			height: transform.height * scale.y,
		},
		mask: mask && { ...mask, feather: mask.feather * scale.x },
	};
}

function scaleTexture({
	texture,
	scale,
}: {
	texture: TextureUploadDescriptor;
	scale: FrameScale;
}): TextureUploadDescriptor {
	// Pictures of a clip keep their own size; the layer showing them is scaled.
	if (texture.kind !== "rendered" || !texture.isCanvasSized) return texture;
	const { width, height } = scale;
	return {
		...texture,
		contentHash: `${texture.contentHash}@${width}x${height}`,
		width,
		height,
		draw: (ctx) => {
			ctx.save();
			ctx.scale(scale.x, scale.y);
			texture.draw(ctx);
			ctx.restore();
		},
	};
}
