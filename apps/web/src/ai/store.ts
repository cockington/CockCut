import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AiConnection } from "./client";
import {
	type AiProviderId,
	type AiTask,
	getAiProvider,
	normalizeBaseUrl,
} from "./providers";

interface TaskSetup {
	/** null: captions and narration run on the device, and the rest is off. */
	provider: AiProviderId | null;
	model: string;
}

interface AiSettings {
	tasks: Record<AiTask, TaskSetup>;
	keys: Partial<Record<AiProviderId, string>>;
	customUrl: string;
}

interface AiStore extends AiSettings {
	setProvider: (args: { task: AiTask; provider: AiProviderId | null }) => void;
	setModel: (args: { task: AiTask; model: string }) => void;
	setKey: (args: { provider: AiProviderId; key: string }) => void;
	setCustomUrl: (url: string) => void;
}

/** Kept in this browser only; keys go nowhere but the service they are for. */
export const useAiStore = create<AiStore>()(
	persist(
		(set) => ({
			tasks: {
				speech: { provider: null, model: "" },
				voice: { provider: null, model: "" },
				text: { provider: null, model: "" },
				image: { provider: null, model: "" },
			},
			keys: {},
			customUrl: "",
			setProvider: ({ task, provider }) =>
				set(({ tasks }) => ({
					tasks: {
						...tasks,
						[task]: {
							provider,
							model: provider
								? (getAiProvider({ id: provider }).models[task] ?? "")
								: "",
						},
					},
				})),
			setModel: ({ task, model }) =>
				set(({ tasks }) => ({
					tasks: { ...tasks, [task]: { ...tasks[task], model } },
				})),
			setKey: ({ provider, key }) =>
				set(({ keys }) => ({ keys: { ...keys, [provider]: key } })),
			setCustomUrl: (customUrl) => set({ customUrl }),
		}),
		{
			name: "ai-settings",
			version: 1,
			// Settings saved before a task existed don't have it.
			merge: (saved, current) => {
				const settings = saved as Partial<AiSettings> | undefined;
				return {
					...current,
					...settings,
					tasks: { ...current.tasks, ...settings?.tasks },
				};
			},
			partialize: ({ tasks, keys, customUrl }) => ({ tasks, keys, customUrl }),
		},
	),
);

/** How to reach the service for a task, or null when it isn't fully set up. */
export function getAiConnection({
	settings,
	task,
}: {
	settings: AiSettings;
	task: AiTask;
}): AiConnection | null {
	const { provider: id, model } = settings.tasks[task];
	if (!id || !model.trim()) return null;
	const provider = getAiProvider({ id });
	const key = settings.keys[id]?.trim() ?? "";
	const baseUrl =
		id === "custom"
			? normalizeBaseUrl({ input: settings.customUrl })
			: provider.baseUrl;
	// A server of your own may not need a key.
	if (!baseUrl || (!key && id !== "custom")) return null;
	return {
		name: id === "custom" ? new URL(baseUrl).host : provider.name,
		baseUrl,
		key,
		model: model.trim(),
	};
}

export function useAiConnection({
	task,
}: {
	task: AiTask;
}): AiConnection | null {
	const settings = useAiStore();
	return getAiConnection({ settings, task });
}
