import { createCanvasSurface } from "@/services/renderer/canvas-utils";
import { type OutlineStyle } from "../outlines";
import { cutoutRenderer } from "../renderer";

const SIZE = 112;
const pictures = new Map<OutlineStyle, string>();

/** A small figure with this outline around it, for the buttons. */
export async function getOutlinePicture(style: OutlineStyle): Promise<string> {
	const known = pictures.get(style);
	if (known) return known;

	const figure = createCanvasSurface({ width: SIZE, height: SIZE });
	figure.context.fillStyle = "#3f3f46";
	figure.context.beginPath();
	figure.context.arc(SIZE / 2, SIZE * 0.36, SIZE * 0.15, 0, Math.PI * 2);
	figure.context.fill();
	figure.context.beginPath();
	figure.context.roundRect(
		SIZE * 0.27,
		SIZE * 0.5,
		SIZE * 0.46,
		SIZE * 0.3,
		24,
	);
	figure.context.fill();

	const isDark = style === "shadow";
	const picture = createCanvasSurface({ width: SIZE, height: SIZE });
	// The renderer's canvas is only good until its next use.
	picture.context.drawImage(
		cutoutRenderer.outline({
			source: figure.canvas,
			width: SIZE,
			height: SIZE,
			outline: {
				style,
				color: isDark ? "#000000" : style === "sticker" ? "#ffffff" : "#facc15",
				width: 1,
				distance: 0,
				opacity: 1,
			},
		}),
		0,
		0,
	);
	const blob = await picture.canvas.convertToBlob();
	const url = URL.createObjectURL(blob);
	pictures.set(style, url);
	return url;
}
