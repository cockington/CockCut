import { createCanvas, getContext } from "./cover";
import { type ExportFrames, type ExportJob, renderFrames } from "./frames";
import { GifEncoder } from "./gif-encoder";

export async function writeGif({
	frames,
	job,
	isTransparent,
}: {
	frames: ExportFrames;
	job: ExportJob;
	isTransparent: boolean;
}): Promise<Blob> {
	const width = frames.renderer.outputWidth;
	const height = frames.renderer.outputHeight;
	const encoder = new GifEncoder({ width, height, isTransparent });
	const context = getContext(createCanvas({ width, height }), {
		willReadFrequently: true,
	});
	await renderFrames({
		frames,
		job,
		onFrame: async ({ picture, time, duration }) => {
			context.clearRect(0, 0, width, height);
			context.drawImage(picture, 0, 0, width, height);
			// Rounded from the start of the file, so that errors don't add up.
			const delay =
				Math.round((time + duration) * 100) - Math.round(time * 100);
			encoder.addFrame({
				pixels: context.getImageData(0, 0, width, height).data,
				delay,
			});
			// Lets the page move and Cancel be clicked.
			await new Promise((resolve) => setTimeout(resolve));
		},
	});
	return encoder.finish();
}
