import { loadFonts } from "@/fonts/google-fonts";
import { getTextMeasurementContext } from "@/text/measure-element";
import type { TextLayoutParams } from "@/text/primitives";
import type { LookRenderer } from "@/transitions/preview";
import { getTextAnimationDefinition } from "./animations";
import { getStyledRect } from "./boxes";
import { drawStyledText } from "./draw";
import { layoutStyledText } from "./layout";
import type { TextAnimationSide } from "./motion";
import {
	getCaptionStyle,
	getTemplateFonts,
	getTextEffect,
	getTextTemplate,
} from "./presets";
import type { ActiveTextAnimation } from "./timing";
import type { TextLook } from "./types";

const SAMPLE_FONT = "Montserrat";
const PADDING = 0.09;
const MAX_FONT_SIZE = 0.3;
const BACKDROP = ["#3d4558", "#1d1f2b"] as const;
/** Entrance, rest and exit, as shares of a template's preview. */
const TEMPLATE_IN_END = 0.25;
const TEMPLATE_OUT_START = 0.8;

interface Sample {
	text: TextLayoutParams;
	look: TextLook;
	fonts: string[];
	getAnimations: (progress: number) => ActiveTextAnimation[];
}

function buildSampleText(
	text: Partial<TextLayoutParams> & { content: string },
): TextLayoutParams {
	return {
		fontSize: 15,
		fontFamily: SAMPLE_FONT,
		fontWeight: "bold",
		fontStyle: "normal",
		textAlign: "center",
		letterSpacing: 0,
		lineHeight: 1.2,
		...text,
	};
}

function getSample({ key }: { key: string }): Sample {
	const [kind, type] = [
		key.slice(0, key.indexOf(":")),
		key.slice(key.indexOf(":") + 1),
	];
	if (kind === "template" || kind === "caption") {
		const template =
			kind === "caption" ? getCaptionStyle(type) : getTextTemplate(type);
		if (!template) throw new Error(`Unknown text template '${type}'`);
		const { in: entrance, out: exit, loop, look } = template;
		const accent = look.accent ?? "#ffe135";
		return {
			text: buildSampleText({
				content: template.text,
				fontFamily: template.font,
				fontWeight: template.isBold ? "bold" : "normal",
				textAlign: template.align ?? "center",
				lineHeight: template.lineHeight ?? 1.2,
			}),
			look,
			fonts: getTemplateFonts(template),
			getAnimations: (elapsed) => {
				const clock = { seconds: elapsed * 4, elapsed, accent };
				const active: ActiveTextAnimation[] = [];
				if (entrance && elapsed < TEMPLATE_IN_END) {
					const progress = elapsed / TEMPLATE_IN_END;
					active.push({
						side: "in",
						type: entrance,
						clock: { ...clock, progress },
					});
				}
				if (exit && elapsed > TEMPLATE_OUT_START) {
					const progress = (1 - elapsed) / (1 - TEMPLATE_OUT_START);
					active.push({
						side: "out",
						type: exit,
						clock: { ...clock, progress },
					});
				}
				if (loop) {
					const cycle =
						getTextAnimationDefinition({ side: "loop", type: loop })
							?.defaultDurationSeconds ?? 1;
					const progress = (clock.seconds / cycle) % 1;
					active.push({
						side: "loop",
						type: loop,
						clock: { ...clock, progress },
					});
				}
				return active;
			},
		};
	}
	if (kind === "effect") {
		const effect = getTextEffect(type);
		if (!effect) throw new Error(`Unknown text effect '${type}'`);
		return {
			text: buildSampleText({ content: "Text" }),
			look: effect.look,
			fonts: [SAMPLE_FONT],
			getAnimations: () => [],
		};
	}
	const side = kind as TextAnimationSide;
	return {
		text: buildSampleText({
			content: side === "loop" ? "Go banana" : "Banana",
		}),
		look: {},
		fonts: [SAMPLE_FONT],
		getAnimations: (elapsed) => [
			{
				side,
				type,
				clock: {
					progress: side === "out" ? 1 - elapsed : elapsed,
					seconds: elapsed,
					elapsed,
					accent: "#ffe135",
				},
			},
		],
	};
}

export const getTextPreviewKey = ({
	kind,
	type,
}: {
	kind: "template" | "caption" | "effect" | TextAnimationSide;
	type: string;
}): string => `${kind}:${type}`;

/** Draws the thumbnails of the text panel, each one as big as it can be. */
export const textPreviewService: LookRenderer = {
	async renderStill({ isWanted, ...options }) {
		await loadFonts({ families: getSample({ key: options.key }).fonts });
		// Let the browser breathe: a whole screen of these comes in at once.
		await new Promise((resolve) => setTimeout(resolve, 0));
		if (isWanted()) await this.render(options);
	},
	async render({ key, progress, target }) {
		const ctx = target.getContext("2d");
		if (!ctx) return;
		const { text, look, getAnimations } = getSample({ key });
		const { width, height } = target;
		const layout = layoutStyledText({
			text,
			look,
			canvasHeight: height,
			ctx: getTextMeasurementContext(),
		});
		const rect = getStyledRect({ boxes: look.boxes ?? [], layout });
		const scale = Math.min(
			(width * (1 - PADDING * 2)) / rect.width,
			(height * (1 - PADDING * 2)) / rect.height,
			(height * MAX_FONT_SIZE) / layout.fontSize,
		);
		const animations = getAnimations(progress);
		// These run on the GPU, so the thumbnail makes do with a fade.
		const isFaded = animations.some(
			({ side, type }) => getTextAnimationDefinition({ side, type })?.overlay,
		);

		const backdrop = ctx.createLinearGradient(0, 0, width, height);
		backdrop.addColorStop(0, BACKDROP[0]);
		backdrop.addColorStop(1, BACKDROP[1]);
		ctx.fillStyle = backdrop;
		ctx.fillRect(0, 0, width, height);
		ctx.save();
		if (isFaded) ctx.globalAlpha = animations[0].clock.progress;
		ctx.translate(width / 2, height / 2);
		ctx.scale(scale, scale);
		ctx.translate(-rect.left - rect.width / 2, -rect.top - rect.height / 2);
		drawStyledText({
			ctx,
			layout,
			look,
			textColor: "#ffffff",
			animations,
			canvasSize: { width: width / scale, height: height / scale },
		});
		ctx.restore();
	},
};
