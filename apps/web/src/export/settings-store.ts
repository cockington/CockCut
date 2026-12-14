import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
	AudioFormat,
	ExportCodec,
	ExportQuality,
	VideoFormat,
} from "./index";
import { DEFAULT_AUDIO_BITRATE } from "./settings";

export type ExportTab = "video" | "gif" | "audio";

interface ExportSettings {
	tab: ExportTab;
	video: {
		format: VideoFormat;
		/** null: the format's usual one. */
		codec: ExportCodec | null;
		quality: ExportQuality;
		/** Bits per second, in place of the quality. */
		bitrate: number | null;
		/** null: as large as the project. */
		resolution: number | null;
		/** null: the project's. */
		fps: number | null;
		includeAudio: boolean;
		startWithCover: boolean;
	};
	gif: { resolution: number; fps: number; keepTransparency: boolean };
	audio: { format: AudioFormat; bitrate: number };
}

interface ExportSettingsStore extends ExportSettings {
	setTab: (tab: ExportTab) => void;
	setVideo: (changes: Partial<ExportSettings["video"]>) => void;
	setGif: (changes: Partial<ExportSettings["gif"]>) => void;
	setAudio: (changes: Partial<ExportSettings["audio"]>) => void;
}

/** What was chosen last, ready for the next export. */
export const useExportSettings = create<ExportSettingsStore>()(
	persist(
		(set) => ({
			tab: "video",
			video: {
				format: "mp4",
				codec: null,
				quality: "high",
				bitrate: null,
				resolution: null,
				fps: null,
				includeAudio: true,
				startWithCover: false,
			},
			gif: { resolution: 480, fps: 15, keepTransparency: true },
			audio: { format: "m4a", bitrate: DEFAULT_AUDIO_BITRATE },
			setTab: (tab) => set({ tab }),
			setVideo: (changes) =>
				set(({ video }) => ({ video: { ...video, ...changes } })),
			setGif: (changes) => set(({ gif }) => ({ gif: { ...gif, ...changes } })),
			setAudio: (changes) =>
				set(({ audio }) => ({ audio: { ...audio, ...changes } })),
		}),
		{ name: "export-settings" },
	),
);
