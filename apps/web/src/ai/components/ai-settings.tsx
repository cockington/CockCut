"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
	Section,
	SectionContent,
	SectionField,
	SectionFields,
	SectionHeader,
	SectionTitle,
} from "@/components/section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { checkServer } from "../client";
import {
	AI_PROVIDERS,
	AI_TASKS,
	type AiProvider,
	type AiProviderId,
	type AiTask,
	getProvidersForTask,
	normalizeBaseUrl,
} from "../providers";
import { useAiStore } from "../store";

const OFF = "off";

const TASK_INFO: Record<AiTask, { name: string; text: string; off: string }> = {
	speech: {
		name: "Speech",
		text: "Turns what people say into captions.",
		off: "On this device (free)",
	},
	voice: {
		name: "Narration",
		text: "Reads your text out loud.",
		off: "On this device (free)",
	},
	text: { name: "Text", text: "Translates captions.", off: "Off" },
	image: {
		name: "Pictures",
		text: "Edits photos and makes new pictures.",
		off: "Off",
	},
};

type ModelLists = Partial<Record<AiProviderId, string[]>>;

export function AiSettings() {
	const tasks = useAiStore((state) => state.tasks);
	const [models, setModels] = useState<ModelLists>({});
	const used = AI_PROVIDERS.filter(({ id }) =>
		AI_TASKS.some((task) => tasks[task].provider === id),
	);

	return (
		<div className="flex flex-col">
			<p className="text-muted-foreground p-4 pb-2 text-xs">
				Choose who does each AI job. It runs on your own account with that
				service, which may charge you.
			</p>
			{AI_TASKS.map((task) => (
				<TaskSettings key={task} task={task} models={models} />
			))}
			{used.map((provider) => (
				<ProviderSettings
					key={provider.id}
					provider={provider}
					onModels={(list) =>
						setModels((current) => ({ ...current, [provider.id]: list }))
					}
				/>
			))}
			{used.length > 0 && (
				<p className="text-muted-foreground p-4 text-xs">
					Your keys are saved in this browser, not on our server. They and the
					audio, text or photos you use AI on go straight to the service you
					picked. Don&apos;t save a key on a shared computer.
				</p>
			)}
		</div>
	);
}

function TaskSettings({ task, models }: { task: AiTask; models: ModelLists }) {
	const { provider, model } = useAiStore((state) => state.tasks[task]);
	const setProvider = useAiStore((state) => state.setProvider);
	const setModel = useAiStore((state) => state.setModel);
	const providers = getProvidersForTask({ task });
	const info = TASK_INFO[task];
	const listId = `ai-models-${task}`;

	return (
		<Section showTopBorder={false}>
			<SectionHeader>
				<SectionTitle className="flex-1">{info.name}</SectionTitle>
			</SectionHeader>
			<SectionContent>
				<SectionFields>
					<SectionField label={info.text}>
						<Select
							value={provider ?? OFF}
							onValueChange={(value) =>
								setProvider({
									task,
									provider:
										providers.find(({ id }) => id === value)?.id ?? null,
								})
							}
						>
							<SelectTrigger aria-label={`${info.name} service`}>
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value={OFF}>{info.off}</SelectItem>
								{providers.map(({ id, name }) => (
									<SelectItem key={id} value={id}>
										{id === "custom" ? "Your own server" : name}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</SectionField>
					{provider && (
						<SectionField label="Model">
							<Input
								value={model}
								onChange={(event) =>
									setModel({ task, model: event.target.value })
								}
								placeholder="Model name"
								aria-label={`${info.name} model`}
								list={listId}
								spellCheck={false}
								autoComplete="off"
							/>
							<datalist id={listId}>
								{(models[provider] ?? []).map((id) => (
									<option key={id} value={id} />
								))}
							</datalist>
						</SectionField>
					)}
				</SectionFields>
			</SectionContent>
		</Section>
	);
}

function ProviderSettings({
	provider,
	onModels,
}: {
	provider: AiProvider;
	onModels: (models: string[]) => void;
}) {
	const key = useAiStore((state) => state.keys[provider.id] ?? "");
	const customUrl = useAiStore((state) => state.customUrl);
	const setKey = useAiStore((state) => state.setKey);
	const setCustomUrl = useAiStore((state) => state.setCustomUrl);
	const [isKeyShown, setIsKeyShown] = useState(false);
	const [isChecking, setIsChecking] = useState(false);

	const isCustom = provider.id === "custom";
	const baseUrl = isCustom
		? normalizeBaseUrl({ input: customUrl })
		: provider.baseUrl;

	const check = async () => {
		if (!baseUrl) {
			toast.error("That address doesn't look right", {
				description: "It should look like https://example.com/v1",
			});
			return;
		}
		setIsChecking(true);
		try {
			const models = await checkServer({
				server: {
					name: isCustom ? "Your server" : provider.name,
					baseUrl,
					key: key.trim(),
				},
				path: provider.checkPath,
			});
			onModels(models);
			toast.success("It works", {
				description:
					models.length > 0
						? `${models.length} models. Click a Model box to see them.`
						: undefined,
			});
		} catch (error) {
			toast.error("The connection didn't work", {
				description: error instanceof Error ? error.message : undefined,
			});
		} finally {
			setIsChecking(false);
		}
	};

	return (
		<Section showTopBorder={false}>
			<SectionHeader className="justify-between">
				<SectionTitle className="flex-1">
					{isCustom ? "Your own server" : `${provider.name} account`}
				</SectionTitle>
				{provider.keyUrl && (
					<a
						href={provider.keyUrl}
						target="_blank"
						rel="noreferrer"
						className="text-primary-ink text-xs underline"
					>
						Get a key
					</a>
				)}
			</SectionHeader>
			<SectionContent>
				<SectionFields>
					{isCustom && (
						<SectionField label="Address (OpenAI-compatible)">
							<Input
								value={customUrl}
								onChange={(event) => setCustomUrl(event.target.value)}
								placeholder="http://localhost:8080/v1"
								aria-label="Server address"
								spellCheck={false}
								autoComplete="off"
							/>
						</SectionField>
					)}
					<SectionField
						label={isCustom ? "API key (if it needs one)" : "API key"}
					>
						<Input
							type="password"
							value={key}
							onChange={(event) =>
								setKey({ provider: provider.id, key: event.target.value })
							}
							showPassword={isKeyShown}
							onShowPasswordChange={setIsKeyShown}
							aria-label={`${provider.name} API key`}
							autoComplete="off"
							data-1p-ignore
							data-lpignore="true"
						/>
					</SectionField>
					<Button
						variant="secondary"
						onClick={() => void check()}
						disabled={isChecking || (!isCustom && !key.trim())}
					>
						{isChecking && <Spinner className="mr-1" />}
						Check connection
					</Button>
				</SectionFields>
			</SectionContent>
		</Section>
	);
}
