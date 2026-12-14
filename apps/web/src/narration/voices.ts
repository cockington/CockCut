export const NARRATION_LANGUAGES = [
	{ code: "pt", name: "Portuguese" },
	{ code: "en", name: "English" },
	{ code: "es", name: "Spanish" },
	{ code: "fr", name: "French" },
	{ code: "ko", name: "Korean" },
] as const;
export type NarrationLanguage = (typeof NARRATION_LANGUAGES)[number]["code"];

export const NARRATION_VOICES = [
	...[1, 2, 3, 4, 5].map((n) => ({ id: `F${n}`, name: `Woman ${n}` })),
	...[1, 2, 3, 4, 5].map((n) => ({ id: `M${n}`, name: `Man ${n}` })),
];

/** What has to be downloaded the first time. */
export const NARRATION_MEGABYTES = 263;
export const NARRATION_LICENSE_URL =
	"https://huggingface.co/Supertone/supertonic-2/blob/main/LICENSE";

/** The voices Groq's model has; anywhere else the name has to be typed. */
export const GROQ_VOICES: Record<string, string[]> = {
	"canopylabs/orpheus-v1-english": [
		"autumn",
		"diana",
		"hannah",
		"austin",
		"daniel",
		"troy",
	],
	"canopylabs/orpheus-arabic-saudi": [
		"abdullah",
		"fahad",
		"sultan",
		"lulwa",
		"noura",
		"aisha",
	],
};

/** The language of the browser, if the model speaks it. */
export function guessLanguage(): NarrationLanguage {
	const own = typeof navigator === "undefined" ? "" : navigator.language;
	return (
		NARRATION_LANGUAGES.find(({ code }) => own.startsWith(code))?.code ?? "en"
	);
}
