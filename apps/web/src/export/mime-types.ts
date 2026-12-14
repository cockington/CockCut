import type { ExportFormat } from "./index";

export const EXPORT_MIME_TYPES: Record<ExportFormat, string> = {
	mp4: "video/mp4",
	mov: "video/quicktime",
	webm: "video/webm",
	gif: "image/gif",
	m4a: "audio/mp4",
	wav: "audio/wav",
	ogg: "audio/ogg",
};
