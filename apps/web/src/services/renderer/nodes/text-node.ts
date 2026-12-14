import { BaseNode } from "./base-node";
import type { TextElement } from "@/timeline";
import type { ActiveLook, EffectPass } from "@/effects/types";
import type { BlendMode, Transform } from "@/rendering";
import { drawMeasuredTextLayout, drawTextBackground } from "@/text/primitives";
import type { MeasuredTextElement } from "@/text/measure-element";
import { getWordShares } from "@/subtitles/captions";
import { drawStyledText } from "@/text-styles/draw";
import type { ActiveTextAnimation } from "@/text-styles/timing";

export type TextNodeParams = TextElement & {
	transform: Transform;
	opacity: number;
	blendMode?: BlendMode;
	canvasCenter: { x: number; y: number };
	canvasHeight: number;
	textBaseline?: CanvasTextBaseline;
};

export interface ResolvedTextNodeState {
	transform: Transform;
	opacity: number;
	textColor: string;
	backgroundColor: string;
	looks: ActiveLook[];
	effectPasses: EffectPass[][];
	measuredText: MeasuredTextElement;
	textAnimations: ActiveTextAnimation[];
}

export class TextNode extends BaseNode<TextNodeParams, ResolvedTextNodeState> {}

export function renderTextToContext({
	node,
	ctx,
}: {
	node: TextNode;
	ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
}): void {
	const resolved = node.resolved;
	if (!resolved) {
		return;
	}

	const x = resolved.transform.position.x + node.params.canvasCenter.x;
	const y = resolved.transform.position.y + node.params.canvasCenter.y;
	const baseline = node.params.textBaseline ?? "middle";

	ctx.save();
	ctx.translate(x, y);
	ctx.scale(resolved.transform.scaleX, resolved.transform.scaleY);
	if (resolved.transform.rotate) {
		ctx.rotate((resolved.transform.rotate * Math.PI) / 180);
	}

	const { measuredText, textColor, backgroundColor } = resolved;
	const background = {
		ctx,
		layout: measuredText,
		background: measuredText.resolvedBackground,
		backgroundColor,
	};
	if (measuredText.styled) {
		drawStyledText({
			ctx,
			layout: measuredText.styled,
			look: node.params.look ?? {},
			textColor,
			textDecoration: measuredText.textDecoration,
			animations: resolved.textAnimations,
			canvasSize: {
				width: node.params.canvasCenter.x * 2,
				height: node.params.canvasHeight,
			},
			drawBackground: () => drawTextBackground(background),
			wordTimes: getWordShares({ element: node.params }),
			marks: node.params.caption?.marks,
		});
	} else {
		drawMeasuredTextLayout({
			...background,
			textColor,
			textBaseline: baseline,
		});
	}

	ctx.restore();
}
