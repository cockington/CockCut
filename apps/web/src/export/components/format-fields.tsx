"use client";

import { canEncodeVideo } from "mediabunny";
import { type ReactNode, useEffect, useState } from "react";
import { SliderField } from "@/components/slider-field";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type { ExportCodec, ExportQuality } from "@/export";
import {
	CODEC_LABELS,
	FORMAT_CODECS,
	GIF_FRAME_RATES,
	GIF_RESOLUTIONS,
	getAudioBitrates,
	getExportSize,
	MAX_BITRATE,
	MIN_BITRATE,
	VIDEO_FRAME_RATES,
	VIDEO_RESOLUTIONS,
} from "@/export/settings";
import { useExportSettings } from "@/export/settings-store";
import type { TCanvasSize } from "@/project/types";

const AS_PROJECT = "project";
const CUSTOM = "custom";

const QUALITY_LABELS: Record<ExportQuality, string> = {
	low: "Low",
	medium: "Medium",
	high: "High (recommended)",
	very_high: "Very high",
};

function Field({ label, children }: { label: string; children: ReactNode }) {
	return (
		<div className="flex flex-col gap-1.5">
			<Label>{label}</Label>
			{children}
		</div>
	);
}

function SelectField<Value extends string>({
	label,
	value,
	options,
	onChange,
}: {
	label: string;
	value: Value;
	options: { value: Value; label: string; isDisabled?: boolean }[];
	onChange: (value: Value) => void;
}) {
	return (
		<Field label={label}>
			<Select
				value={value}
				onValueChange={(next) => {
					const option = options.find((item) => item.value === next);
					if (option) onChange(option.value);
				}}
			>
				<SelectTrigger className="w-full" aria-label={label}>
					<SelectValue />
				</SelectTrigger>
				{/* Dialogs are above everything, menus included. */}
				<SelectContent className="z-300">
					{options.map((option) => (
						<SelectItem
							key={option.value}
							value={option.value}
							disabled={option.isDisabled}
						>
							{option.label}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
		</Field>
	);
}

function SwitchField({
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

/** Codecs this computer can't write at this size. */
function useMissingCodecs(size: TCanvasSize): ExportCodec[] {
	const [missing, setMissing] = useState<ExportCodec[]>([]);
	const { width, height } = size;
	useEffect(() => {
		let isCurrent = true;
		const codecs = Object.keys(CODEC_LABELS) as ExportCodec[];
		void Promise.all(
			codecs.map((codec) => canEncodeVideo(codec, { width, height })),
		).then((answers) => {
			if (isCurrent) setMissing(codecs.filter((_, index) => !answers[index]));
		});
		return () => {
			isCurrent = false;
		};
	}, [width, height]);
	return missing;
}

export function VideoFields({
	canvasSize,
	projectFps,
	recommendedBitrate,
}: {
	canvasSize: TCanvasSize;
	projectFps: number;
	recommendedBitrate: number;
}) {
	const { video, setVideo } = useExportSettings();
	const missing = useMissingCodecs(
		getExportSize({ canvasSize, resolution: video.resolution }),
	);
	const codecs = FORMAT_CODECS[video.format];
	const codec = video.codec ?? codecs[0];
	return (
		<div className="flex flex-col gap-4">
			<div className="grid grid-cols-2 gap-x-3 gap-y-4">
				<SelectField
					label="Resolution"
					value={video.resolution ? String(video.resolution) : AS_PROJECT}
					options={[
						{
							value: AS_PROJECT,
							label: `Project (${canvasSize.width} × ${canvasSize.height})`,
						},
						...VIDEO_RESOLUTIONS.map(({ value, label }) => {
							const size = getExportSize({ canvasSize, resolution: value });
							return {
								value: String(value),
								label: `${label} (${size.width} × ${size.height})`,
							};
						}),
					]}
					onChange={(value) =>
						setVideo({
							resolution: value === AS_PROJECT ? null : Number(value),
						})
					}
				/>
				<SelectField
					label="Frame rate"
					value={video.fps ? String(video.fps) : AS_PROJECT}
					options={[
						{
							value: AS_PROJECT,
							label: `Project (${Number(projectFps.toFixed(2))} fps)`,
						},
						...VIDEO_FRAME_RATES.map((value) => ({
							value: String(value),
							label: `${value} fps`,
						})),
					]}
					onChange={(value) =>
						setVideo({ fps: value === AS_PROJECT ? null : Number(value) })
					}
				/>
				<SelectField
					label="Format"
					value={video.format}
					options={[
						{ value: "mp4", label: "MP4" },
						{ value: "mov", label: "MOV" },
						{ value: "webm", label: "WebM (can be transparent)" },
					]}
					onChange={(format) => setVideo({ format, codec: null })}
				/>
				<SelectField
					label="Codec"
					value={codec}
					options={codecs.map((value) => ({
						value,
						label: missing.includes(value)
							? `${CODEC_LABELS[value]} – not on this computer`
							: CODEC_LABELS[value],
						isDisabled: missing.includes(value),
					}))}
					onChange={(value) => setVideo({ codec: value })}
				/>
				<SelectField
					label="Quality"
					value={video.bitrate ? CUSTOM : video.quality}
					options={[
						...(Object.keys(QUALITY_LABELS) as ExportQuality[]).map(
							(value) => ({ value, label: QUALITY_LABELS[value] }),
						),
						{ value: CUSTOM, label: "Custom bitrate" },
					]}
					onChange={(value) =>
						setVideo(
							value === CUSTOM
								? {
										bitrate: Math.max(
											MIN_BITRATE,
											Math.round(recommendedBitrate / 1_000_000) * 1_000_000,
										),
									}
								: { quality: value, bitrate: null },
						)
					}
				/>
			</div>
			{video.bitrate && (
				<SliderField
					label="Bitrate"
					value={video.bitrate}
					min={MIN_BITRATE}
					max={MAX_BITRATE}
					step={1_000_000}
					format={(value) => `${value / 1_000_000} Mbps`}
					onCommit={(value) => setVideo({ bitrate: value || null })}
				/>
			)}
			<SwitchField
				label="Include sound"
				checked={video.includeAudio}
				onChange={(includeAudio) => setVideo({ includeAudio })}
			/>
			<SwitchField
				label="Start the video with the cover"
				checked={video.startWithCover}
				onChange={(startWithCover) => setVideo({ startWithCover })}
			/>
		</div>
	);
}

export function GifFields({
	canvasSize,
	isTransparent,
}: {
	canvasSize: TCanvasSize;
	isTransparent: boolean;
}) {
	const { gif, setGif } = useExportSettings();
	return (
		<div className="flex flex-col gap-4">
			<div className="grid grid-cols-2 gap-3">
				<SelectField
					label="Resolution"
					value={String(gif.resolution)}
					options={GIF_RESOLUTIONS.map(({ value, label }) => {
						const size = getExportSize({ canvasSize, resolution: value });
						return {
							value: String(value),
							label: `${label} (${size.width} × ${size.height})`,
						};
					})}
					onChange={(value) => setGif({ resolution: Number(value) })}
				/>
				<SelectField
					label="Frame rate"
					value={String(gif.fps)}
					options={GIF_FRAME_RATES.map((value) => ({
						value: String(value),
						label: `${value} fps`,
					}))}
					onChange={(value) => setGif({ fps: Number(value) })}
				/>
			</div>
			{isTransparent && (
				<div className="flex flex-col gap-1">
					<SwitchField
						label="Transparent background"
						checked={gif.keepTransparency}
						onChange={(keepTransparency) => setGif({ keepTransparency })}
					/>
					<p className="text-muted-foreground text-xs">
						GIFs have no half-transparent pixels, so soft edges and glows turn
						hard. Off puts black behind them.
					</p>
				</div>
			)}
		</div>
	);
}

export function AudioFields() {
	const { audio, setAudio } = useExportSettings();
	return (
		<div className="grid grid-cols-2 gap-3">
			<SelectField
				label="Format"
				value={audio.format}
				options={[
					{ value: "mp3", label: "MP3" },
					{ value: "m4a", label: "M4A (AAC)" },
					{ value: "wav", label: "WAV (no loss)" },
					{ value: "ogg", label: "OGG (Opus)" },
				]}
				onChange={(format) =>
					setAudio({
						format,
						bitrate: Math.min(
							audio.bitrate,
							...getAudioBitrates({ format }).slice(-1),
						),
					})
				}
			/>
			{audio.format !== "wav" && (
				<SelectField
					label="Quality"
					value={String(audio.bitrate)}
					options={getAudioBitrates({ format: audio.format }).map((value) => ({
						value: String(value),
						label: `${value / 1000} kbps`,
					}))}
					onChange={(value) => setAudio({ bitrate: Number(value) })}
				/>
			)}
		</div>
	);
}
