"use client";

import { useEffect, useState } from "react";
import { useAiConnection, useAiStore } from "@/ai/store";
import { useAssetsPanelStore } from "@/components/editor/panels/assets/assets-panel-store";
import {
	Section,
	SectionContent,
	SectionField,
	SectionHeader,
	SectionTitle,
} from "@/components/section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { EditorCore } from "@/core";
import { useEditor } from "@/editor/use-editor";
import {
	type NarrationLine,
	type Narrator,
	narrate,
	useNarrationJobStore,
} from "@/narration/job";
import {
	GROQ_VOICES,
	guessLanguage,
	NARRATION_LANGUAGES,
	NARRATION_LICENSE_URL,
	NARRATION_MEGABYTES,
	NARRATION_VOICES,
	type NarrationLanguage,
} from "@/narration/voices";
import {
	recordVoice,
	stopRecording,
	useRecorderStore,
} from "../voice-recorder";

export function VoiceView() {
	return (
		<div className="h-full overflow-y-auto pt-1">
			<Recorder />
			<NarrationSection />
		</div>
	);
}

function Recorder() {
	const editor = useEditor();
	const state = useRecorderStore(({ state }) => state);
	const [isVideoMuted, setIsVideoMuted] = useState(true);
	const [shouldCleanUp, setShouldCleanUp] = useState(true);

	return (
		<Section showTopBorder={false}>
			<SectionHeader>
				<SectionTitle className="flex-1">Record your voice</SectionTitle>
			</SectionHeader>
			<SectionContent className="flex flex-col gap-3">
				{state.status === "idle" && (
					<>
						<p className="text-muted-foreground text-xs">
							The video plays from the playhead while you talk.
						</p>
						<Toggle
							label="Mute the video meanwhile"
							checked={isVideoMuted}
							onChange={setIsVideoMuted}
						/>
						<Toggle
							label="Clean up the microphone"
							checked={shouldCleanUp}
							onChange={setShouldCleanUp}
						/>
						<Button
							onClick={() =>
								void recordVoice({ editor, isVideoMuted, shouldCleanUp })
							}
						>
							<span className="mr-1.5 size-2.5 rounded-full bg-red-500" />
							Record
						</Button>
					</>
				)}
				{state.status === "countdown" && (
					<div className="flex items-center justify-between" role="status">
						<span className="text-2xl font-semibold tabular-nums">
							{state.left}
						</span>
						<Button
							variant="outline"
							size="sm"
							onClick={() => stopRecording({ shouldKeep: false })}
						>
							Cancel
						</Button>
					</div>
				)}
				{state.status === "recording" && (
					<>
						<div className="flex items-center gap-2 text-sm">
							<span className="size-2.5 animate-pulse rounded-full bg-red-500" />
							<RecordingTime since={state.since} />
							<Progress
								className="flex-1"
								value={Math.min(100, Math.sqrt(state.level) * 100)}
							/>
						</div>
						<div className="flex gap-1.5">
							<Button
								className="flex-1"
								onClick={() => stopRecording({ shouldKeep: true })}
							>
								Stop and add
							</Button>
							<Button
								variant="outline"
								onClick={() => stopRecording({ shouldKeep: false })}
							>
								Discard
							</Button>
						</div>
					</>
				)}
				{state.status === "saving" && (
					<div className="flex items-center gap-2 text-sm" role="status">
						<Spinner />
						Saving…
					</div>
				)}
			</SectionContent>
		</Section>
	);
}

function RecordingTime({ since }: { since: number }) {
	const [now, setNow] = useState(() => performance.now());
	useEffect(() => {
		const timer = setInterval(() => setNow(performance.now()), 200);
		return () => clearInterval(timer);
	}, []);
	const seconds = Math.max(0, Math.floor((now - since) / 1000));
	return (
		<span className="tabular-nums">
			{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
		</span>
	);
}

function Toggle({
	label,
	checked,
	onChange,
}: {
	label: string;
	checked: boolean;
	onChange: (checked: boolean) => void;
}) {
	return (
		<div className="flex items-center justify-between">
			<span className="text-sm">{label}</span>
			<Switch aria-label={label} checked={checked} onCheckedChange={onChange} />
		</div>
	);
}

/** The selected texts, in the order they appear. */
function getSelectedLines({ editor }: { editor: EditorCore }): NarrationLine[] {
	const selected = new Set(
		editor.selection.getSelectedElements().map(({ elementId }) => elementId),
	);
	return editor.scenes
		.getActiveScene()
		.tracks.overlay.flatMap((track) =>
			track.elements.flatMap((element) =>
				element.type === "text" &&
				selected.has(element.id) &&
				typeof element.params.content === "string" &&
				element.params.content.trim()
					? [{ text: element.params.content, startTime: element.startTime }]
					: [],
			),
		)
		.sort((a, b) => a.startTime - b.startTime);
}

function NarrationSection() {
	const editor = useEditor();
	const connection = useAiConnection({ task: "voice" });
	const provider = useAiStore((state) => state.tasks.voice.provider);
	const openAiSettings = useAssetsPanelStore((state) => state.openAiSettings);
	const job = useNarrationJobStore((state) => state.job);
	const selectedCount = useEditor(
		(current) => getSelectedLines({ editor: current }).length,
	);
	const [text, setText] = useState("");
	const [language, setLanguage] = useState<NarrationLanguage>(guessLanguage);
	const [voice, setVoice] = useState("F1");
	const [speed, setSpeed] = useState(1.05);
	const [aiVoice, setAiVoice] = useState("");

	const isAi = provider !== null;
	const known =
		provider === "groq" && connection
			? (GROQ_VOICES[connection.model] ?? [])
			: [];
	const chosenAiVoice =
		known.length > 0 && !known.includes(aiVoice) ? known[0] : aiVoice.trim();
	const deviceNarrator: Narrator = { type: "device", voice, language, speed };
	const aiNarrator: Narrator | null =
		connection && chosenAiVoice
			? { type: "ai", connection, voice: chosenAiVoice }
			: null;
	const narrator = isAi ? aiNarrator : deviceNarrator;
	const read = (lines: NarrationLine[]) => {
		if (narrator) void narrate({ editor, lines, narrator });
	};

	return (
		<Section showTopBorder={false}>
			<SectionHeader className="justify-between">
				<SectionTitle className="flex-1">Read text aloud</SectionTitle>
				<Button variant="text" size="sm" onClick={openAiSettings}>
					AI settings
				</Button>
			</SectionHeader>
			<SectionContent className="flex flex-col gap-3">
				<Textarea
					value={text}
					onChange={(event) => setText(event.target.value)}
					placeholder="Type what to say"
					aria-label="Text to read"
					className="min-h-24"
				/>
				{isAi ? (
					<AiVoice
						known={known}
						voice={known.length > 0 ? chosenAiVoice : aiVoice}
						isReady={connection !== null}
						onChange={setAiVoice}
					/>
				) : (
					<>
						<div className="grid grid-cols-2 gap-2">
							<SectionField label="Language">
								<Select
									value={language}
									onValueChange={(value) => {
										const picked = NARRATION_LANGUAGES.find(
											({ code }) => code === value,
										);
										if (picked) setLanguage(picked.code);
									}}
								>
									<SelectTrigger aria-label="Language" className="w-full">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										{NARRATION_LANGUAGES.map(({ code, name }) => (
											<SelectItem key={code} value={code}>
												{name}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</SectionField>
							<SectionField label="Voice">
								<Select value={voice} onValueChange={setVoice}>
									<SelectTrigger aria-label="Voice" className="w-full">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										{NARRATION_VOICES.map(({ id, name }) => (
											<SelectItem key={id} value={id}>
												{name}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</SectionField>
						</div>
						<SectionField label={`Speed: ${speed.toFixed(2)}x`}>
							<Slider
								aria-label="Reading speed"
								min={0.7}
								max={1.6}
								step={0.05}
								value={[speed]}
								onValueChange={([value]) => setSpeed(value)}
							/>
						</SectionField>
					</>
				)}
				{job ? (
					<div className="flex flex-col gap-2" role="status">
						<div className="flex items-center justify-between text-sm">
							<span>
								{job.label}…{" "}
								{job.progress > 0 ? `${Math.round(job.progress)}%` : ""}
							</span>
							<Button
								variant="outline"
								size="sm"
								onClick={() => job.controller.abort()}
							>
								Cancel
							</Button>
						</div>
						<Progress value={job.progress} />
					</div>
				) : (
					<>
						<Button
							disabled={!narrator || !text.trim()}
							onClick={() =>
								read([{ text, startTime: editor.playback.getCurrentTime() }])
							}
						>
							Read at the playhead
						</Button>
						<Button
							variant="secondary"
							disabled={!narrator || selectedCount === 0}
							onClick={() => read(getSelectedLines({ editor }))}
						>
							{selectedCount > 1
								? `Read the ${selectedCount} selected texts`
								: "Read the selected text"}
						</Button>
					</>
				)}
				<p className="text-muted-foreground text-xs">
					{isAi ? (
						"Your text is sent to the service you picked."
					) : (
						<>
							The voice runs in your browser, and your text stays there. The
							first time it downloads {NARRATION_MEGABYTES} MB. It&apos;s
							Supertonic 2, under the{" "}
							<a
								href={NARRATION_LICENSE_URL}
								target="_blank"
								rel="noreferrer"
								className="underline"
							>
								OpenRAIL-M licence
							</a>
							: don&apos;t use it to deceive or harm people.
						</>
					)}
				</p>
			</SectionContent>
		</Section>
	);
}

function AiVoice({
	known,
	voice,
	isReady,
	onChange,
}: {
	known: string[];
	voice: string;
	isReady: boolean;
	onChange: (voice: string) => void;
}) {
	if (!isReady) {
		return (
			<p className="text-muted-foreground text-xs">
				Finish setting up the narration service in the AI settings.
			</p>
		);
	}
	return (
		<SectionField label="Voice">
			{known.length > 0 ? (
				<Select value={voice} onValueChange={onChange}>
					<SelectTrigger aria-label="Voice" className="w-full">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						{known.map((name) => (
							<SelectItem key={name} value={name} className="capitalize">
								{name}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
			) : (
				<Input
					value={voice}
					onChange={(event) => onChange(event.target.value)}
					placeholder="The name your server uses"
					aria-label="Voice"
					spellCheck={false}
					autoComplete="off"
				/>
			)}
		</SectionField>
	);
}
