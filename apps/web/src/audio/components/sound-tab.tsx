"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ElementParamsTab } from "@/components/editor/panels/properties/components/element-params-tab";
import {
	Section,
	SectionContent,
	SectionField,
	SectionFields,
	SectionHeader,
	SectionTitle,
} from "@/components/section";
import { Button } from "@/components/ui/button";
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
import { useEditor } from "@/editor/use-editor";
import { getSourceTimeAtClipTime } from "@/retime";
import type { AudioElement, VideoElement } from "@/timeline";
import { hasAnimatedVolume } from "@/timeline/audio-state";
import { useElementPreview } from "@/timeline/hooks/use-element-preview";
import { cn } from "@/utils/ui";
import { TICKS_PER_SECOND } from "@/wasm";
import {
	duckClip,
	levelClip,
	markBeats,
	removeDucking,
	setBeats,
	setSound,
	useSoundJobStore,
} from "../actions";
import { getBeatTimes } from "../beats";
import { useSoundRenderStore } from "../render-store";
import type { ChannelMode, KeptPart, SoundSettings } from "../types";
import { getVoiceEffect, VOICE_EFFECTS, VOICE_GROUPS } from "../voices";

const AUDIO_PARAM_KEYS = ["volume", "muted"] as const;
const MAX_FADE_SECONDS = 10;

const CHANNELS: { value: ChannelMode | "stereo"; label: string }[] = [
	{ value: "stereo", label: "As recorded" },
	{ value: "mono", label: "Both sides mixed" },
	{ value: "left", label: "Only the left" },
	{ value: "right", label: "Only the right" },
	{ value: "swap", label: "Sides swapped" },
];

const PARTS: { value: KeptPart | "all"; label: string }[] = [
	{ value: "all", label: "Everything" },
	{ value: "voice", label: "Only the voice" },
	{ value: "music", label: "Only the music" },
];

const TONES: Record<string, Pick<SoundSettings, "low" | "mid" | "high">> = {
	Flat: { low: 0, mid: 0, high: 0 },
	Bass: { low: 8, mid: -1, high: 0 },
	Bright: { low: -2, mid: 0, high: 7 },
	Warm: { low: 4, mid: 1, high: -4 },
	Speech: { low: -6, mid: 4, high: 2 },
	Club: { low: 7, mid: -3, high: 5 },
};

interface SoundTabProps {
	element: AudioElement | VideoElement;
	trackId: string;
}

export function SoundTab(props: SoundTabProps) {
	return <SoundControls key={props.element.id} {...props} />;
}

function SoundControls({ element, trackId }: SoundTabProps) {
	const editor = useEditor();
	const { renderElement } = useElementPreview<AudioElement | VideoElement>({
		trackId,
		elementId: element.id,
		fallback: element,
	});
	const rendering = useSoundRenderStore(({ count }) => count);
	const ref = { editor, trackId, elementId: element.id };
	const sound = renderElement.sound ?? {};
	const controls: ControlProps = {
		element: renderElement,
		trackId,
		sound,
		preview: (changes) => setSound({ ...ref, changes, isPreview: true }),
		apply: (changes) => setSound({ ...ref, changes }),
	};

	return (
		<>
			<ElementParamsTab
				element={element}
				trackId={trackId}
				paramKeys={AUDIO_PARAM_KEYS}
				sectionKey="audio"
			/>
			{rendering > 0 && (
				<div
					className="text-muted-foreground flex items-center gap-2 border-b px-4 py-2 text-xs"
					role="status"
				>
					<Spinner className="size-3.5" />
					Preparing the sound…
				</div>
			)}
			<FadeSection {...controls} />
			<VoiceSection {...controls} />
			<CleanSection {...controls} />
			<ToneSection {...controls} />
			<BeatSection {...controls} />
			<DuckSection {...controls} />
		</>
	);
}

interface ControlProps {
	element: AudioElement | VideoElement;
	trackId: string;
	/** With what is being dragged applied. */
	sound: SoundSettings;
	preview: (changes: Partial<SoundSettings>) => void;
	apply: (changes: Partial<SoundSettings>) => void;
}

function SoundSection({
	id,
	title,
	children,
}: {
	id: string;
	title: string;
	children: React.ReactNode;
}) {
	return (
		<Section collapsible sectionKey={id}>
			<SectionHeader>
				<SectionTitle>{title}</SectionTitle>
			</SectionHeader>
			<SectionContent>
				<SectionFields>{children}</SectionFields>
			</SectionContent>
		</Section>
	);
}

function SliderField({
	label,
	value,
	min = 0,
	max,
	step,
	format,
	onPreview,
	onCommit,
}: {
	label: string;
	value: number;
	min?: number;
	max: number;
	step: number;
	format: (value: number) => string;
	/** Left out when trying it would take too long. */
	onPreview?: (value: number) => void;
	onCommit: (value: number) => void;
}) {
	const [dragged, setDragged] = useState<number | null>(null);
	const shown = dragged ?? value;
	return (
		<div className="flex flex-col gap-2">
			<div className="flex items-center justify-between text-sm">
				<span>{label}</span>
				<button
					type="button"
					className="text-muted-foreground hover:text-foreground cursor-pointer text-xs tabular-nums"
					title="Back to nothing"
					onClick={() => onCommit(0)}
				>
					{format(shown)}
				</button>
			</div>
			<Slider
				aria-label={label}
				min={min}
				max={max}
				step={step}
				value={[shown]}
				onValueChange={([next]) => {
					setDragged(next);
					onPreview?.(next);
				}}
				onValueCommit={([next]) => {
					setDragged(null);
					onCommit(next);
				}}
			/>
		</div>
	);
}

const formatSeconds = (value: number) => `${value.toFixed(1)}s`;
const formatPercent = (value: number) => `${Math.round(value * 100)}%`;
const formatDb = (value: number) =>
	`${value > 0 ? "+" : ""}${value.toFixed(0)} dB`;

function FadeSection({
	element,
	trackId,
	sound,
	preview,
	apply,
}: ControlProps) {
	const editor = useEditor();
	const job = useSoundJobStore(({ job }) => job);
	const max = Math.min(
		MAX_FADE_SECONDS,
		Math.max(0.1, element.duration / TICKS_PER_SECOND),
	);
	const toTicks = (seconds: number) => Math.round(seconds * TICKS_PER_SECOND);
	return (
		<SoundSection id={`${element.id}:fade`} title="Volume shape">
			<SliderField
				label="Fade in"
				value={Math.min(max, (sound.fadeIn ?? 0) / TICKS_PER_SECOND)}
				max={max}
				step={0.1}
				format={formatSeconds}
				onPreview={(value) => preview({ fadeIn: toTicks(value) })}
				onCommit={(value) => apply({ fadeIn: toTicks(value) })}
			/>
			<SliderField
				label="Fade out"
				value={Math.min(max, (sound.fadeOut ?? 0) / TICKS_PER_SECOND)}
				max={max}
				step={0.1}
				format={formatSeconds}
				onPreview={(value) => preview({ fadeOut: toTicks(value) })}
				onCommit={(value) => apply({ fadeOut: toTicks(value) })}
			/>
			<div className="flex items-center justify-between">
				<span className="text-sm">
					Even loudness
					{sound.level ? (
						<span className="text-muted-foreground ml-1.5 text-xs tabular-nums">
							{sound.level > 0 ? "+" : ""}
							{sound.level.toFixed(1)} dB
						</span>
					) : null}
				</span>
				{job?.kind === "level" && job.elementId === element.id ? (
					<Spinner className="size-4" />
				) : (
					<Switch
						aria-label="Even loudness"
						checked={!!sound.level}
						disabled={job !== null}
						onCheckedChange={(checked) => {
							if (checked) {
								void levelClip({ editor, trackId, elementId: element.id });
							} else {
								apply({ level: undefined });
							}
						}}
					/>
				)}
			</div>
			<p className="text-muted-foreground text-xs">
				Brings every clip you turn it on for to the same loudness.
			</p>
		</SoundSection>
	);
}

function VoiceSection({ element, sound, apply }: ControlProps) {
	const editor = useEditor();
	const current = sound.voice && getVoiceEffect(sound.voice.key);
	const [group, setGroup] = useState<string>(current?.group ?? "Voices");
	return (
		<SoundSection id={`${element.id}:voice`} title="Voice changer">
			<div className="flex flex-wrap gap-1">
				{VOICE_GROUPS.map((name) => (
					<Button
						key={name}
						size="sm"
						variant={group === name ? "secondary" : "text"}
						className="h-6 px-2 text-xs"
						onClick={() => setGroup(name)}
					>
						{name}
					</Button>
				))}
			</div>
			<div className="grid grid-cols-3 gap-1.5">
				<VoiceButton
					name="None"
					isActive={!sound.voice}
					onClick={() => apply({ voice: undefined })}
				/>
				{VOICE_EFFECTS.filter((effect) => effect.group === group).map(
					({ key, name }) => (
						<VoiceButton
							key={key}
							name={name}
							isActive={sound.voice?.key === key}
							onClick={() =>
								apply({ voice: { key, amount: sound.voice?.amount ?? 1 } })
							}
						/>
					),
				)}
			</div>
			{sound.voice && (
				<>
					<SliderField
						label={`How much ${current?.name ?? ""}`}
						value={sound.voice.amount}
						min={0.05}
						max={1}
						step={0.05}
						format={formatPercent}
						onCommit={(amount) =>
							apply({
								voice:
									sound.voice && amount > 0
										? { key: sound.voice.key, amount }
										: undefined,
							})
						}
					/>
					<Button
						variant="outline"
						size="sm"
						onClick={() => {
							editor.playback.seek({ time: element.startTime });
							editor.playback.play();
						}}
					>
						Play this clip
					</Button>
				</>
			)}
		</SoundSection>
	);
}

function VoiceButton({
	name,
	isActive,
	onClick,
}: {
	name: string;
	isActive: boolean;
	onClick: () => void;
}) {
	return (
		<button
			type="button"
			aria-pressed={isActive}
			title={name}
			className={cn(
				"bg-accent text-foreground/80 hover:text-foreground min-w-0 cursor-pointer truncate rounded-md border border-transparent px-1.5 py-2 text-center text-[0.7rem]",
				isActive && "border-primary text-primary-ink",
			)}
			onClick={onClick}
		>
			{name}
		</button>
	);
}

function CleanSection({ element, sound, apply }: ControlProps) {
	return (
		<SoundSection id={`${element.id}:clean`} title="Clean up">
			<SliderField
				label="Reduce noise"
				value={sound.denoise ?? 0}
				max={1}
				step={0.05}
				format={formatPercent}
				onCommit={(denoise) => apply({ denoise })}
			/>
			<SliderField
				label="Enhance voice"
				value={sound.enhance ?? 0}
				max={1}
				step={0.05}
				format={formatPercent}
				onCommit={(enhance) => apply({ enhance })}
			/>
			<SectionField label="Keep">
				<Choice
					label="Keep"
					options={PARTS}
					value={sound.keep ?? "all"}
					onChange={(value) =>
						apply({ keep: value === "all" ? undefined : value })
					}
				/>
				{sound.keep && (
					<p className="text-muted-foreground mt-1.5 text-xs">
						For stereo songs with the singer in the middle. Some of the rest can
						stay, and a mono recording doesn&apos;t change.
					</p>
				)}
			</SectionField>
			<SectionField label="Channels">
				<Choice
					label="Channels"
					options={CHANNELS}
					value={sound.channels ?? "stereo"}
					onChange={(value) =>
						apply({ channels: value === "stereo" ? undefined : value })
					}
				/>
			</SectionField>
		</SoundSection>
	);
}

function Choice<Value extends string>({
	label,
	options,
	value,
	onChange,
}: {
	label: string;
	options: { value: Value; label: string }[];
	value: Value;
	onChange: (value: Value) => void;
}) {
	return (
		<Select
			value={value}
			onValueChange={(next) => {
				const option = options.find(({ value }) => value === next);
				if (option) onChange(option.value);
			}}
		>
			<SelectTrigger className="w-full" aria-label={label}>
				<SelectValue />
			</SelectTrigger>
			<SelectContent>
				{options.map(({ value, label }) => (
					<SelectItem key={value} value={value}>
						{label}
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	);
}

function ToneSection({ element, sound, apply }: ControlProps) {
	const isActive = (tone: (typeof TONES)[string]) =>
		(["low", "mid", "high"] as const).every(
			(band) => (sound[band] ?? 0) === tone[band],
		);
	return (
		<SoundSection id={`${element.id}:tone`} title="Equalizer">
			<div className="grid grid-cols-3 gap-1.5">
				{Object.entries(TONES).map(([name, tone]) => (
					<VoiceButton
						key={name}
						name={name}
						isActive={isActive(tone)}
						onClick={() => apply(tone)}
					/>
				))}
			</div>
			{(
				[
					["low", "Low"],
					["mid", "Middle"],
					["high", "High"],
				] as const
			).map(([band, label]) => (
				<SliderField
					key={band}
					label={label}
					value={sound[band] ?? 0}
					min={-15}
					max={15}
					step={1}
					format={formatDb}
					onCommit={(value) => apply({ [band]: value })}
				/>
			))}
		</SoundSection>
	);
}

function BeatSection({ element, trackId }: ControlProps) {
	const editor = useEditor();
	const job = useSoundJobStore(({ job }) => job);
	const ref = { editor, trackId, elementId: element.id };
	const count = getBeatTimes(element).length;
	const isBusy = job?.kind === "beats" && job.elementId === element.id;

	const toggleAtPlayhead = () => {
		const clipTime = editor.playback.getCurrentTime() - element.startTime;
		if (clipTime < 0 || clipTime > element.duration) {
			toast.info("Move the playhead over this clip first");
			return;
		}
		const at = Math.round(
			element.trimStart +
				getSourceTimeAtClipTime({ clipTime, retime: element.retime }),
		);
		const beats = element.beats ?? [];
		const others = beats.filter(
			(beat) => Math.abs(beat - at) > TICKS_PER_SECOND * 0.05,
		);
		setBeats({
			...ref,
			beats: others.length < beats.length ? others : [...beats, at],
		});
	};

	return (
		<SoundSection id={`${element.id}:beats`} title="Beats">
			<p className="text-muted-foreground text-xs">
				Marks the beat on the clip. Other clips snap to the marks, so cuts land
				on the music.
			</p>
			<div className="grid grid-cols-2 gap-1.5">
				<Button
					variant="outline"
					size="sm"
					disabled={job !== null}
					onClick={() => void markBeats({ ...ref, which: "all" })}
				>
					{isBusy && <Spinner className="mr-1 size-3.5" />}
					Every beat
				</Button>
				<Button
					variant="outline"
					size="sm"
					disabled={job !== null}
					onClick={() => void markBeats({ ...ref, which: "strong" })}
				>
					Once a bar
				</Button>
				<Button variant="outline" size="sm" onClick={toggleAtPlayhead}>
					At the playhead
				</Button>
				<Button
					variant="outline"
					size="sm"
					disabled={!element.beats}
					onClick={() => setBeats({ ...ref, beats: undefined })}
				>
					Clear
				</Button>
			</div>
			{count > 0 && (
				<p className="text-muted-foreground text-xs">
					{count} {count === 1 ? "mark" : "marks"}. “At the playhead” also takes
					a mark away.
				</p>
			)}
		</SoundSection>
	);
}

function DuckSection({ element, trackId }: ControlProps) {
	const editor = useEditor();
	const job = useSoundJobStore(({ job }) => job);
	const [reduction, setReduction] = useState(14);
	const ref = { editor, trackId, elementId: element.id };
	const isAnimated = hasAnimatedVolume({ element });
	return (
		<SoundSection id={`${element.id}:duck`} title="Make room for voices">
			<p className="text-muted-foreground text-xs">
				For background music: turns this clip down whenever another clip can be
				heard.
			</p>
			<SliderField
				label="Turn down by"
				value={reduction}
				min={3}
				max={40}
				step={1}
				format={(value) => `${value.toFixed(0)} dB`}
				onCommit={(value) => setReduction(value || 14)}
			/>
			<div className="flex gap-1.5">
				<Button
					variant="outline"
					size="sm"
					className="flex-1"
					disabled={job !== null}
					onClick={() => void duckClip({ ...ref, reduction })}
				>
					{job?.kind === "duck" && <Spinner className="mr-1 size-3.5" />}
					{isAnimated ? "Do it again" : "Turn down"}
				</Button>
				{isAnimated && (
					<Button
						variant="outline"
						size="sm"
						onClick={() => removeDucking(ref)}
					>
						Remove
					</Button>
				)}
			</div>
			<p className="text-muted-foreground text-xs">
				It writes volume keyframes, in place of any that are there. Do it again
				after moving clips.
			</p>
		</SoundSection>
	);
}
