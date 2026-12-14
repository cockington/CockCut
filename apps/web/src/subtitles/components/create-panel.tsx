"use client";

import {
	AlertCircleIcon,
	CloudUploadIcon,
	Download04Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { type ReactNode, useRef, useState } from "react";
import { toast } from "sonner";
import { isAbort } from "@/ai/client";
import { useAiConnection } from "@/ai/store";
import { useAssetsPanelStore } from "@/components/editor/panels/assets/assets-panel-store";
import { SectionField } from "@/components/section";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useEditor } from "@/editor/use-editor";
import {
	CAPTION_LENGTHS,
	type CaptionLength,
} from "@/transcription/caption-defaults";
import { TRANSCRIPTION_DIAGNOSTICS_SCOPE } from "@/transcription/diagnostics";
import { TRANSCRIPTION_MODELS } from "@/transcription/models";
import { TRANSCRIPTION_LANGUAGES } from "@/transcription/supported-languages";
import { downloadBlob } from "@/utils/browser";
import { type CaptionTrack, getCaptionText, toSeconds } from "../captions";
import { generateCaptions } from "../generate";
import { insertCaptions, type TimeSpan } from "../insert";
import { parseSubtitleFile } from "../parse";
import { useCaptionsStore } from "../store";
import { getCaptionPosition, getCaptionSize } from "../style";
import type { SubtitleCue } from "../types";
import {
	SUBTITLE_FORMATS,
	type SubtitleFormat,
	writeSubtitles,
} from "../write";
import { TranslateCaptions } from "./translate-captions";
import { useCaptionTrack } from "./use-caption-track";

type Source = "all" | "selected";

export function CreatePanel({ header }: { header: ReactNode }) {
	const editor = useEditor();
	const settings = useCaptionsStore();
	const { job, setJob, problem, setProblem } = settings;
	const { track } = useCaptionTrack();
	const speechAi = useAiConnection({ task: "speech" });
	const openAiSettings = useAssetsPanelStore((state) => state.openAiSettings);

	const fileInputRef = useRef<HTMLInputElement>(null);
	const [script, setScript] = useState("");
	const [source, setSource] = useState<Source>("all");
	const [warnings, setWarnings] = useState<string[]>([]);

	const diagnostics = useEditor((current) =>
		current.diagnostics.getActive({ scope: TRANSCRIPTION_DIAGNOSTICS_SCOPE }),
	);
	const clips = useEditor((current) =>
		current.timeline
			.getElementsWithTracks({
				elements: current.selection.getSelectedElements(),
			})
			.filter(({ element }) => ["video", "audio"].includes(element.type))
			.map(({ element }) => element),
	);
	// The choice only counts while there is something selected.
	const isSelectionUsed = source === "selected" && clips.length > 0;

	const insert = async ({
		captions,
		spans,
	}: {
		captions: SubtitleCue[];
		spans?: TimeSpan[];
	}) => {
		const { replacesOld } = settings;
		const { canvasSize } = editor.project.getActive().settings;
		// Among others that stay, they should look the same.
		const element = spans && track?.captions[0];
		const size = element && getCaptionSize({ element, canvasSize });
		const look =
			element && size
				? {
						styleType: element.look?.preset ?? null,
						size,
						position: getCaptionPosition({ element, canvasSize }),
					}
				: {
						styleType: settings.styleType,
						size: settings.size,
						position: settings.position,
					};
		const trackId = await insertCaptions({
			editor,
			captions,
			...look,
			replacesOld,
			spans,
		});
		if (!trackId) return false;
		settings.setTrackId(trackId);
		return true;
	};

	const generate = async () => {
		const controller = new AbortController();
		const onStep = (step: string) => setJob({ step, controller });
		onStep("Getting the audio...");
		setProblem(null);
		setWarnings([]);
		const spans = isSelectionUsed ? clips : undefined;
		const projectId = editor.project.getActive().metadata.id;
		try {
			const { captions, language } = await generateCaptions({
				editor,
				connection: speechAi,
				clips: spans ? new Set(clips.map(({ id }) => id)) : null,
				language: settings.language,
				modelId: settings.modelId,
				length: settings.length,
				script,
				onStep,
				signal: controller.signal,
			});
			// They are of no use to a project that was opened meanwhile.
			if (editor.project.getActiveOrNull()?.metadata.id !== projectId) return;
			await insert({ captions, spans });
			const heard = TRANSCRIPTION_LANGUAGES.find(
				({ code }) => code === language,
			);
			toast.success(
				`Added ${captions.length} ${captions.length === 1 ? "caption" : "captions"}`,
				{
					description:
						settings.language === "auto" && heard
							? `In ${heard.name}. Not right? Pick the language and try again.`
							: undefined,
				},
			);
			settings.setPanel("edit");
		} catch (error) {
			if (isAbort(error)) return;
			console.error("Transcription failed:", error);
			setProblem(
				error instanceof Error ? error.message : "Something went wrong",
			);
		} finally {
			setJob(null);
		}
	};

	const importFile = async ({ file }: { file: File }) => {
		setProblem(null);
		setWarnings([]);
		try {
			const {
				captions,
				skippedCueCount,
				warnings: found,
			} = parseSubtitleFile({ fileName: file.name, input: await file.text() });
			if (!(await insert({ captions }))) {
				setProblem("There are no captions in that file.");
				return;
			}
			setWarnings(
				skippedCueCount > 0
					? [
							`Imported ${captions.length} captions and skipped ${skippedCueCount} that couldn't be read.`,
							...found,
						]
					: found,
			);
		} catch (error) {
			console.error("Subtitle import failed:", error);
			setProblem(
				error instanceof Error ? error.message : "Something went wrong",
			);
		}
	};

	return (
		<div className="flex h-full flex-col pt-2">
			<div className="flex shrink-0 flex-col gap-2 border-b px-2 pb-2">
				{header}
				<div className="flex gap-2">
					<Button
						variant="secondary"
						size="sm"
						className="flex-1 gap-1.5"
						disabled={job !== null}
						onClick={() => fileInputRef.current?.click()}
					>
						<HugeiconsIcon icon={CloudUploadIcon} />
						Import
					</Button>
					<ExportMenu track={track} />
				</div>
				<input
					ref={fileInputRef}
					type="file"
					accept=".srt,.vtt,.ass,.lrc"
					className="hidden"
					onChange={(event) => {
						const file = event.target.files?.[0];
						event.target.value = "";
						if (file) void importFile({ file });
					}}
				/>
			</div>

			<div className="scrollbar-hidden flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-3">
				<SectionField label="Spoken language">
					<Select
						value={settings.language}
						onValueChange={(value) =>
							settings.change({
								language:
									TRANSCRIPTION_LANGUAGES.find(({ code }) => code === value)
										?.code ?? "auto",
							})
						}
					>
						<SelectTrigger aria-label="Spoken language">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="auto">Auto detect</SelectItem>
							{TRANSCRIPTION_LANGUAGES.map(({ code, name }) => (
								<SelectItem key={code} value={code}>
									{name}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</SectionField>

				<SectionField label="Caption length">
					<Select
						value={settings.length}
						onValueChange={(value) =>
							settings.change({ length: value as CaptionLength })
						}
					>
						<SelectTrigger aria-label="Caption length">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							{CAPTION_LENGTHS.map(({ id, name }) => (
								<SelectItem key={id} value={id}>
									{name}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</SectionField>

				<SectionField label="Listen to">
					<Select
						value={isSelectionUsed ? "selected" : "all"}
						onValueChange={(value) => setSource(value as Source)}
					>
						<SelectTrigger aria-label="Listen to">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="all">Everything on the timeline</SelectItem>
							<SelectItem value="selected" disabled={clips.length === 0}>
								{clips.length === 0
									? "Selected clips (none yet)"
									: `Selected clips (${clips.length})`}
							</SelectItem>
						</SelectContent>
					</Select>
				</SectionField>

				{!speechAi && (
					<SectionField label="Accuracy">
						<Select
							value={settings.modelId}
							onValueChange={(value) => {
								const model = TRANSCRIPTION_MODELS.find(
									({ id }) => id === value,
								);
								if (model) settings.change({ modelId: model.id });
							}}
						>
							<SelectTrigger aria-label="Accuracy">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								{TRANSCRIPTION_MODELS.map(({ id, name, megabytes }) => (
									<SelectItem key={id} value={id}>
										{`${name} (${megabytes} MB)`}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
						<p className="text-muted-foreground mt-1.5 text-xs">
							{
								TRANSCRIPTION_MODELS.find(({ id }) => id === settings.modelId)
									?.description
							}{" "}
							Downloaded once, then kept in this browser.
						</p>
					</SectionField>
				)}

				<SectionField label="Script (optional)">
					<Textarea
						aria-label="Script"
						placeholder="Know what is said? Paste it here, and it is only matched to the voice."
						className="md:text-xs"
						value={script}
						onChange={(event) => setScript(event.target.value)}
					/>
				</SectionField>

				<div className="flex items-center justify-between">
					<Label htmlFor="replace-captions" className="text-xs">
						Replace existing captions
					</Label>
					<Switch
						id="replace-captions"
						checked={settings.replacesOld}
						onCheckedChange={(replacesOld) => settings.change({ replacesOld })}
					/>
				</div>

				<p className="text-muted-foreground text-xs">
					{speechAi
						? `Runs on ${speechAi.name} with ${speechAi.model}. Your audio is sent there.`
						: "Runs on this device. Your audio isn't sent anywhere."}{" "}
					<button
						type="button"
						className="text-primary-ink cursor-pointer underline"
						onClick={openAiSettings}
					>
						Change
					</button>
				</p>

				<TranslateCaptions />
			</div>

			<div className="flex shrink-0 flex-col gap-2 border-t p-2">
				{diagnostics.map(({ id, message }) => (
					<p
						key={id}
						className="text-muted-foreground flex items-center gap-1.5 text-xs"
					>
						<HugeiconsIcon
							icon={AlertCircleIcon}
							size={14}
							className="shrink-0"
						/>
						{message}
					</p>
				))}
				{problem && (
					<p
						role="alert"
						className="bg-destructive/10 border-destructive/20 text-destructive rounded-md border p-2 text-xs"
					>
						{problem}
					</p>
				)}
				{warnings.length > 0 && (
					<ul className="space-y-1 rounded-md border border-amber-500/20 bg-amber-500/10 p-2 text-xs text-amber-700">
						{warnings.map((warning) => (
							<li key={warning}>{warning}</li>
						))}
					</ul>
				)}
				<Button
					className="w-full"
					onClick={() => void generate()}
					disabled={job !== null || diagnostics.length > 0}
				>
					{job && <Spinner className="mr-1" />}
					{job?.step ??
						(script.trim() ? "Match script to voice" : "Generate captions")}
				</Button>
				{job && (
					<Button
						variant="outline"
						className="w-full"
						onClick={() => job.controller.abort()}
					>
						Cancel
					</Button>
				)}
			</div>
		</div>
	);
}

function ExportMenu({ track }: { track: CaptionTrack | null }) {
	const projectName = useEditor(
		(editor) => editor.project.getActiveOrNull()?.metadata.name,
	);

	const save = ({ format }: { format: SubtitleFormat }) => {
		if (!track) return;
		const text = writeSubtitles({
			format,
			cues: track.captions.map((element) => ({
				text: getCaptionText({ element }),
				start: toSeconds(element.startTime),
				end: toSeconds(element.startTime + element.duration),
			})),
		});
		const type = SUBTITLE_FORMATS.find(({ id }) => id === format)?.type;
		downloadBlob({
			blob: new Blob([text], { type }),
			filename: `${projectName || "captions"}.${format}`,
		});
	};

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<Button
					variant="secondary"
					size="sm"
					className="flex-1 gap-1.5"
					disabled={!track}
				>
					<HugeiconsIcon icon={Download04Icon} />
					Export
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent>
				{SUBTITLE_FORMATS.map(({ id, name }) => (
					<DropdownMenuItem key={id} onClick={() => save({ format: id })}>
						{name} (.{id})
					</DropdownMenuItem>
				))}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
