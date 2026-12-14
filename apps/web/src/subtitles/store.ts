import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CaptionLength } from "@/transcription/caption-defaults";
import { DEFAULT_TRANSCRIPTION_MODEL } from "@/transcription/models";
import type {
	TranscriptionLanguage,
	TranscriptionModelId,
} from "@/transcription/types";

interface CaptionsJob {
	step: string;
	controller: AbortController;
}

export type CaptionsPanel = "create" | "styles" | "edit";

interface CaptionSettings {
	language: TranscriptionLanguage;
	length: CaptionLength;
	modelId: TranscriptionModelId;
	/** The style new captions get. Null for plain ones. */
	styleType: string | null;
	/** In percent of the size the style was made for. */
	size: number;
	/** In percent of the height, from the middle down. */
	position: number;
	replacesOld: boolean;
}

interface CaptionsStore extends CaptionSettings {
	panel: CaptionsPanel;
	setPanel: (panel: CaptionsPanel) => void;
	/** What is being transcribed, also while another tab is open. */
	job: CaptionsJob | null;
	setJob: (job: CaptionsJob | null) => void;
	/** Why the last try didn't work. */
	problem: string | null;
	setProblem: (problem: string | null) => void;
	/** The track that is being styled and edited. */
	trackId: string | null;
	setTrackId: (trackId: string | null) => void;
	change: (changes: Partial<CaptionSettings>) => void;
}

export const DEFAULT_CAPTION_SIZE = 100;
export const DEFAULT_CAPTION_POSITION = 32;

export const useCaptionsStore = create<CaptionsStore>()(
	persist(
		(set) => ({
			panel: "create",
			setPanel: (panel) => set({ panel }),
			job: null,
			setJob: (job) => set({ job }),
			problem: null,
			setProblem: (problem) => set({ problem }),
			trackId: null,
			setTrackId: (trackId) => set({ trackId }),
			language: "auto",
			length: "short",
			modelId: DEFAULT_TRANSCRIPTION_MODEL,
			styleType: "caption-highlight",
			size: DEFAULT_CAPTION_SIZE,
			position: DEFAULT_CAPTION_POSITION,
			replacesOld: true,
			change: (changes) => set(changes),
		}),
		{
			name: "captions",
			version: 1,
			partialize: ({
				panel: _panel,
				setPanel: _setPanel,
				job: _job,
				setJob: _setJob,
				problem: _problem,
				setProblem: _setProblem,
				trackId: _trackId,
				setTrackId: _setTrackId,
				change: _change,
				...settings
			}) => settings,
		},
	),
);
