/** Which part of a stereo song to keep. */
export type KeptPart = "voice" | "music";
export type ChannelMode = "left" | "right" | "mono" | "swap";

export interface VoiceChoice {
	key: string;
	/** How strong it is, 0 to 1. */
	amount: number;
}

/** What is done to the sound of a clip, besides its volume and speed. */
export interface SoundSettings {
	/** In ticks of the timeline. */
	fadeIn?: number;
	fadeOut?: number;
	/** Decibels that bring the clip to the common loudness. */
	level?: number;
	/** 0 to 1. */
	denoise?: number;
	/** 0 to 1. */
	enhance?: number;
	keep?: KeptPart;
	channels?: ChannelMode;
	/** Decibels. */
	low?: number;
	mid?: number;
	high?: number;
	voice?: VoiceChoice;
}
