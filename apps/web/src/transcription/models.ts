import type { TranscriptionModel, TranscriptionModelId } from "./types";

/** The "timestamped" ones can also tell when each word is said. */
export const TRANSCRIPTION_MODELS: TranscriptionModel[] = [
	{
		id: "whisper-base",
		name: "Fast",
		huggingFaceId: "onnx-community/whisper-base_timestamped",
		megabytes: 145,
		description: "Good for clear English.",
	},
	{
		id: "whisper-small",
		name: "Balanced",
		huggingFaceId: "onnx-community/whisper-small_timestamped",
		megabytes: 300,
		description: "Good for most videos and languages.",
	},
	{
		id: "whisper-large-v3-turbo",
		name: "Best",
		huggingFaceId: "onnx-community/whisper-large-v3-turbo_timestamped",
		megabytes: 760,
		description: "For music, accents and noise. Needs a good graphics card.",
	},
];

export const DEFAULT_TRANSCRIPTION_MODEL: TranscriptionModelId =
	"whisper-small";
