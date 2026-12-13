import { type AiConnection, AiError, isRecord, requestAi } from "./client";

export interface PhotoTool {
	id: string;
	name: string;
	text: string;
	prompt: string;
	isCutout?: boolean;
}

const KEEP =
	"Keep the framing, the people, their faces and expressions, and every object exactly as they are.";

export const PHOTO_TOOLS: PhotoTool[] = [
	{
		id: "colorize",
		name: "Color it",
		text: "Puts natural color in a black-and-white photo.",
		prompt: `Colorize this photo with natural, believable colors. ${KEEP}`,
	},
	{
		id: "cutout",
		name: "Remove background",
		text: "Leaves only the main subject, on nothing.",
		prompt: `Remove the background completely so that only the main subject is left, with clean edges, on a fully transparent background. Keep the subject exactly as it is: the same position, size, face, colors and details.`,
		isCutout: true,
	},
	{
		id: "restore",
		name: "Restore",
		text: "Clears up blur, noise, scratches and creases.",
		prompt: `Restore this photo: remove blur, noise, compression marks, scratches and creases, and bring back fine detail. Don't change the colors or the style. ${KEEP}`,
	},
];

const MAX_UPLOAD_EDGE = 2048;
const SIZE_STEP = 16;
const TARGET_PIXELS = 1536 * 1024;
const MAX_RATIO = 3;

interface Size {
	width: number;
	height: number;
}

/** Newer image models take any size in steps of 16; others choose for themselves. */
export function getRequestSize({
	model,
	width,
	height,
}: Size & { model: string }): string | null {
	if (!/^gpt-image-([2-9]|\d\d)/.test(model)) return null;
	const ratio = Math.min(MAX_RATIO, Math.max(1 / MAX_RATIO, width / height));
	const snap = (value: number) => Math.round(value / SIZE_STEP) * SIZE_STEP;
	const tall = snap(Math.sqrt(TARGET_PIXELS / ratio));
	// Rounding must not push a 3:1 picture past the limit.
	const wide = Math.min(
		tall * MAX_RATIO,
		Math.max(snap(tall * ratio), Math.ceil(tall / MAX_RATIO / 16) * 16),
	);
	return `${wide}x${tall}`;
}

async function preparePhoto({
	file,
}: {
	file: Blob;
}): Promise<Size & { blob: Blob }> {
	const bitmap = await createImageBitmap(file);
	const { width, height } = bitmap;
	const scale = Math.min(1, MAX_UPLOAD_EDGE / Math.max(width, height));
	const canvas = new OffscreenCanvas(
		Math.max(1, Math.round(width * scale)),
		Math.max(1, Math.round(height * scale)),
	);
	const context = canvas.getContext("2d");
	if (!context)
		throw new AiError({ message: "This browser couldn't read the photo." });
	context.imageSmoothingQuality = "high";
	context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
	bitmap.close();
	return {
		width,
		height,
		blob: await canvas.convertToBlob({ type: "image/png" }),
	};
}

async function hasTransparency({
	picture,
}: {
	picture: Blob;
}): Promise<boolean> {
	const edge = 64;
	const bitmap = await createImageBitmap(picture);
	const context = new OffscreenCanvas(edge, edge).getContext("2d");
	if (!context) return true;
	context.drawImage(bitmap, 0, 0, edge, edge);
	bitmap.close();
	const { data } = context.getImageData(0, 0, edge, edge);
	return data.some((value, index) => index % 4 === 3 && value < 128);
}

async function readPicture({
	answer,
	connection,
	signal,
}: {
	answer: unknown;
	connection: AiConnection;
	signal?: AbortSignal;
}): Promise<Blob> {
	const first: unknown =
		isRecord(answer) && Array.isArray(answer.data) ? answer.data[0] : null;
	if (isRecord(first)) {
		if (typeof first.b64_json === "string") {
			const bytes = Uint8Array.from(atob(first.b64_json), (char) =>
				char.charCodeAt(0),
			);
			return new Blob([bytes], { type: getImageType({ bytes }) });
		}
		if (typeof first.url === "string") {
			const response = await fetch(first.url, {
				signal,
				credentials: "omit",
				referrerPolicy: "no-referrer",
			}).catch((error: unknown) => {
				if (signal?.aborted) throw error;
				return null;
			});
			if (response?.ok) return response.blob();
		}
	}
	throw new AiError({ message: `${connection.name} didn't send a picture.` });
}

function getImageType({ bytes }: { bytes: Uint8Array }): string {
	if (bytes[0] === 0xff && bytes[1] === 0xd8) return "image/jpeg";
	if (bytes[0] === 0x52 && bytes[1] === 0x49) return "image/webp";
	return "image/png";
}

export async function editPhoto({
	connection,
	file,
	prompt,
	isCutout = false,
	signal,
}: {
	connection: AiConnection;
	file: Blob;
	prompt: string;
	isCutout?: boolean;
	signal?: AbortSignal;
}): Promise<Blob> {
	const { blob, width, height } = await preparePhoto({ file });
	const body = new FormData();
	body.append("model", connection.model);
	body.append("image", blob, "photo.png");
	body.append("prompt", prompt);
	const size = getRequestSize({ model: connection.model, width, height });
	if (size) body.append("size", size);
	if (isCutout) {
		body.append("background", "transparent");
		body.append("output_format", "png");
	}
	const answer = await requestAi({
		server: connection,
		path: "/images/edits",
		body,
		signal,
	});
	const picture = await readPicture({ answer, connection, signal });
	if (isCutout && !(await hasTransparency({ picture }))) {
		throw new AiError({
			message: `${connection.model} left the background in. Pick a model that can make transparent pictures.`,
		});
	}
	return picture;
}

export async function makePicture({
	connection,
	prompt,
	width,
	height,
	signal,
}: Size & {
	connection: AiConnection;
	prompt: string;
	signal?: AbortSignal;
}): Promise<Blob> {
	const size = getRequestSize({ model: connection.model, width, height });
	const answer = await requestAi({
		server: connection,
		path: "/images/generations",
		body: { model: connection.model, prompt, ...(size ? { size } : {}) },
		signal,
	});
	return readPicture({ answer, connection, signal });
}
