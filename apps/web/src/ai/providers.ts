/** What the app asks an AI service to do. */
export const AI_TASKS = ["speech", "voice", "text", "image"] as const;
export type AiTask = (typeof AI_TASKS)[number];

export type AiProviderId = "openai" | "groq" | "openrouter" | "custom";

export interface AiProvider {
	id: AiProviderId;
	name: string;
	/** Where its OpenAI-style API lives. The custom one comes from the user. */
	baseUrl: string;
	keyUrl?: string;
	/** A GET that only works with a valid key. */
	checkPath: string;
	/** The tasks it can do, and the model each one starts with. */
	models: Partial<Record<AiTask, string>>;
}

export const AI_PROVIDERS: AiProvider[] = [
	{
		id: "openai",
		name: "OpenAI",
		baseUrl: "https://api.openai.com/v1",
		keyUrl: "https://platform.openai.com/api-keys",
		checkPath: "/models",
		models: {
			speech: "gpt-transcribe",
			text: "gpt-6-luna",
			image: "gpt-image-2.6-sunburst",
		},
	},
	{
		id: "groq",
		name: "Groq",
		baseUrl: "https://api.groq.com/openai/v1",
		keyUrl: "https://console.groq.com/keys",
		checkPath: "/models",
		models: {
			speech: "whisper-large-v3-turbo",
			voice: "canopylabs/orpheus-v1-english",
			text: "openai/gpt-oss-120b",
		},
	},
	{
		id: "openrouter",
		name: "OpenRouter",
		baseUrl: "https://openrouter.ai/api/v1",
		keyUrl: "https://openrouter.ai/settings/keys",
		checkPath: "/key",
		models: { text: "openrouter/auto" },
	},
	{
		id: "custom",
		name: "Custom",
		baseUrl: "",
		checkPath: "/models",
		models: { speech: "", voice: "", text: "", image: "" },
	},
];

export function getAiProvider({ id }: { id: AiProviderId }): AiProvider {
	const provider = AI_PROVIDERS.find((candidate) => candidate.id === id);
	if (!provider) throw new Error(`Unknown AI service: ${id}`);
	return provider;
}

export function getProvidersForTask({ task }: { task: AiTask }): AiProvider[] {
	return AI_PROVIDERS.filter(({ models }) => models[task] !== undefined);
}

/**
 * Tidies a typed address: no trailing slash, and no endpoint if someone pasted
 * a full one. Returns null when it isn't a web address.
 */
export function normalizeBaseUrl({ input }: { input: string }): string | null {
	const trimmed = input.trim();
	if (!trimmed) return null;
	const isLocal = /^(localhost|127\.|\[::1\])/i.test(trimmed);
	const withScheme = /^[a-z]+:\/\//i.test(trimmed)
		? trimmed
		: `${isLocal ? "http" : "https"}://${trimmed}`;
	try {
		const url = new URL(withScheme);
		if (url.protocol !== "https:" && url.protocol !== "http:") return null;
		const path = url.pathname
			.replace(
				/\/(chat\/completions|audio\/(transcriptions|speech)|images\/(generations|edits)|models)\/?$/,
				"",
			)
			.replace(/\/+$/, "");
		return `${url.origin}${path}`;
	} catch {
		return null;
	}
}
