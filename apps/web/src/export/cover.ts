import type { ProjectCover, TCanvasSize } from "@/project/types";

/** Large enough for any platform, small enough to keep in the project. */
const MAX_COVER_SIDE = 1920;

/** A chosen picture, made small enough to be saved with the project. */
export async function readCoverPicture({
	file,
}: {
	file: Blob;
}): Promise<string> {
	const picture = await createImageBitmap(file);
	const scale = Math.min(
		1,
		MAX_COVER_SIDE / Math.max(picture.width, picture.height),
	);
	const canvas = createCanvas({
		width: Math.max(1, Math.round(picture.width * scale)),
		height: Math.max(1, Math.round(picture.height * scale)),
	});
	getContext(canvas).drawImage(picture, 0, 0, canvas.width, canvas.height);
	picture.close();
	return canvas.toDataURL("image/jpeg", 0.9);
}

/** Fills the whole frame with the picture, cutting off what sticks out. */
export async function drawCoverPicture({
	cover,
	size,
}: {
	cover: Extract<ProjectCover, { type: "image" }>;
	size: TCanvasSize;
}): Promise<HTMLCanvasElement> {
	const picture = new Image();
	picture.src = cover.dataUrl;
	await picture.decode();
	const canvas = createCanvas(size);
	const scale = Math.max(
		size.width / picture.naturalWidth,
		size.height / picture.naturalHeight,
	);
	const width = picture.naturalWidth * scale;
	const height = picture.naturalHeight * scale;
	getContext(canvas).drawImage(
		picture,
		(size.width - width) / 2,
		(size.height - height) / 2,
		width,
		height,
	);
	return canvas;
}

export function createCanvas({ width, height }: TCanvasSize) {
	const canvas = document.createElement("canvas");
	canvas.width = width;
	canvas.height = height;
	return canvas;
}

export function getContext(
	canvas: HTMLCanvasElement,
	options?: CanvasRenderingContext2DSettings,
): CanvasRenderingContext2D {
	const context = canvas.getContext("2d", options);
	if (!context) throw new Error("Could not draw the picture");
	return context;
}

export function toJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
	return new Promise((resolve, reject) => {
		canvas.toBlob(
			(blob) =>
				blob ? resolve(blob) : reject(new Error("Could not save the picture")),
			"image/jpeg",
			0.92,
		);
	});
}
