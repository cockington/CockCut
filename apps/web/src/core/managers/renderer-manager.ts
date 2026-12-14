import {
	getOpaqueBackground,
	isTransparentBackground,
} from "@/background/color";
import type { EditorCore } from "@/core";
import type { RootNode } from "@/services/renderer/nodes/root-node";
import {
	type ExportOptions,
	type ExportResult,
	isAudioFormat,
	isVideoFormat,
} from "@/export";
import { createCanvas, drawCoverPicture, toJpeg } from "@/export/cover";
import {
	ExportCancelled,
	type ExportFrames,
	type ExportJob,
	getTicksPerFrame,
} from "@/export/frames";
import {
	clampRange,
	CODEC_LABELS,
	DEFAULT_AUDIO_BITRATE,
	estimateVideoBytes,
	FORMAT_CODECS,
	getExportSize,
	getVideoBitrate,
} from "@/export/settings";
import { writeGif } from "@/export/write-gif";
import { sliceAudio, writeAudio, writeVideo } from "@/export/write-media";
import type { TCanvasSize } from "@/project/types";
import { CanvasRenderer } from "@/services/renderer/canvas-renderer";
import { buildScene } from "@/services/renderer/scene-builder";
import { createTimelineAudioBuffer } from "@/media/audio";
import { canEncodeVideo } from "mediabunny";
import { formatTimecode } from "opencut-wasm";
import { TICKS_PER_SECOND } from "@/wasm";
import { frameRateToFloat } from "@/fps/utils";
import { downloadBlob } from "@/utils/browser";

type SnapshotResult =
	| { success: true; blob: Blob; filename: string }
	| { success: false; error: string };

export class RendererManager {
	private renderTree: RootNode | null = null;
	private _isDegraded = false;
	private listeners = new Set<() => void>();

	constructor(private editor: EditorCore) {}

	get isDegraded(): boolean {
		return this._isDegraded;
	}

	setDegraded(degraded: boolean): void {
		if (this._isDegraded === degraded) return;
		this._isDegraded = degraded;
		this.notify();
	}

	setRenderTree({ renderTree }: { renderTree: RootNode | null }): void {
		this.renderTree = renderTree;
		this.notify();
	}

	getRenderTree(): RootNode | null {
		return this.renderTree;
	}

	async saveSnapshot(): Promise<{ success: boolean; error?: string }> {
		const snapshot = await this.createSnapshot();
		if (!snapshot.success) {
			return snapshot;
		}

		downloadBlob({ blob: snapshot.blob, filename: snapshot.filename });
		return { success: true };
	}

	async copySnapshot(): Promise<{ success: boolean; error?: string }> {
		if (typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) {
			return {
				success: false,
				error: "Clipboard image copy is not supported in this browser",
			};
		}

		const snapshot = await this.createSnapshot();
		if (!snapshot.success) {
			return snapshot;
		}

		try {
			await navigator.clipboard.write([
				new ClipboardItem({
					[snapshot.blob.type || "image/png"]: snapshot.blob,
				}),
			]);
			return { success: true };
		} catch (error) {
			console.error("Copy snapshot failed:", error);
			return {
				success: false,
				error: error instanceof Error ? error.message : "Unknown error",
			};
		}
	}

	private async createSnapshot(): Promise<SnapshotResult> {
		try {
			const renderTree = this.getRenderTree();
			const activeProject = this.editor.project.getActive();

			if (!renderTree || !activeProject) {
				return { success: false, error: "No project or scene to capture" };
			}

			const duration = this.editor.timeline.getTotalDuration();
			if (duration === 0) {
				return { success: false, error: "Project is empty" };
			}

			const { canvasSize, fps } = activeProject.settings;
			const renderTime = Math.min(
				this.editor.playback.getCurrentTime(),
				this.editor.timeline.getLastFrameTime(),
			);

			const renderer = new CanvasRenderer({
				width: canvasSize.width,
				height: canvasSize.height,
				fps,
			});

			const tempCanvas = document.createElement("canvas");
			tempCanvas.width = canvasSize.width;
			tempCanvas.height = canvasSize.height;

			await renderer.renderToCanvas({
				node: renderTree,
				time: renderTime,
				targetCanvas: tempCanvas,
			});

			const blob = await new Promise<Blob | null>((resolve) => {
				tempCanvas.toBlob((result) => resolve(result), "image/png");
			});

			if (!blob) {
				return { success: false, error: "Failed to create image" };
			}

			const timecode = formatTimecode({ time: renderTime, rate: fps })!.replace(/:/g, "-");
			const safeName =
				activeProject.metadata.name.replace(/[<>:"/\\|?*]/g, "-").trim() ||
				"snapshot";
			const filename = `${safeName}-${timecode}.png`;

			return { success: true, blob, filename };
		} catch (error) {
			console.error("Snapshot capture failed:", error);
			return {
				success: false,
				error: error instanceof Error ? error.message : "Unknown error",
			};
		}
	}

	/** The scene at any moment and size, with what is behind it filled in. */
	async renderStill({
		time,
		size,
	}: {
		time: number;
		size: TCanvasSize;
	}): Promise<HTMLCanvasElement> {
		const { canvasSize, fps, background } =
			this.editor.project.getActive().settings;
		const duration = this.editor.timeline.getTotalDuration();
		const renderer = new CanvasRenderer({
			...canvasSize,
			fps,
			outputSize: size,
		});
		const canvas = createCanvas(size);
		await renderer.renderToCanvas({
			node: buildScene({
				tracks: this.editor.scenes.getActiveScene().tracks,
				mediaAssets: this.editor.media.getAssets(),
				duration: duration || 1,
				canvasSize,
				background: getOpaqueBackground({ background }),
			}),
			time: Math.min(
				Math.max(0, time),
				this.editor.timeline.getLastFrameTime(),
			),
			targetCanvas: canvas,
		});
		return canvas;
	}

	/** The picture chosen for the project, or else its first frame. */
	async renderCover({
		size,
	}: {
		size: TCanvasSize;
	}): Promise<HTMLCanvasElement> {
		const { cover } = this.editor.project.getActive().settings;
		if (cover?.type === "image") return drawCoverPicture({ cover, size });
		return this.renderStill({ time: cover?.time ?? 0, size });
	}

	async exportProject({
		options,
		onProgress,
		onCancel,
	}: {
		options: ExportOptions;
		/** `isMixing`: the sound is still being put together. */
		onProgress?: (args: { progress: number; isMixing: boolean }) => void;
		onCancel?: () => boolean;
	}): Promise<ExportResult> {
		const { format, quality } = options;

		try {
			const activeProject = this.editor.project.getActive();
			if (!activeProject) {
				return { success: false, error: "No active project" };
			}
			const duration = this.editor.timeline.getTotalDuration();
			if (duration === 0) {
				return { success: false, error: "Project is empty" };
			}

			const { canvasSize, background, cover } = activeProject.settings;
			const fps = options.fps ?? activeProject.settings.fps;
			const range = clampRange({
				range: options.range,
				duration,
				ticksPerFrame: getTicksPerFrame(fps),
			});
			const seconds = (range.end - range.start) / TICKS_PER_SECOND;
			const tracks = this.editor.scenes.getActiveScene().tracks;
			const mediaAssets = this.editor.media.getAssets();
			const isCancelled = () => onCancel?.() ?? false;

			const needsAudio =
				isAudioFormat(format) ||
				(isVideoFormat(format) && options.includeAudio === true);
			const mixShare = needsAudio ? 0.05 : 0;
			let audio: AudioBuffer | null = null;
			if (needsAudio) {
				onProgress?.({ progress: mixShare / 2, isMixing: true });
				const mix = await createTimelineAudioBuffer({
					tracks,
					mediaAssets,
					duration,
				});
				const toSample = (ticks: number) =>
					Math.round((ticks / TICKS_PER_SECOND) * (mix?.sampleRate ?? 0));
				audio =
					mix &&
					sliceAudio({
						audio: mix,
						start: toSample(range.start),
						end: Math.min(mix.length, toSample(range.end)),
					});
			}
			const job: ExportJob = {
				isCancelled,
				onProgress: (progress) =>
					onProgress?.({
						progress: mixShare + progress * (1 - mixShare),
						isMixing: false,
					}),
			};
			const audioBitrate = options.audioBitrate ?? DEFAULT_AUDIO_BITRATE;

			if (isAudioFormat(format)) {
				if (!audio) {
					return { success: false, error: "This project has no sound" };
				}
				const blob = await writeAudio({
					job,
					format,
					audio,
					bitrate: audioBitrate,
				});
				return { success: true, blob };
			}

			const codec =
				format === "gif" ? null : (options.codec ?? FORMAT_CODECS[format][0]);
			// Of the video formats, only WebM with VP9 can be see-through.
			const isTransparent =
				(format === "gif" || codec === "vp9") &&
				options.keepTransparency !== false &&
				isTransparentBackground({ background });
			const size = getExportSize({
				canvasSize,
				resolution: options.resolution,
			});
			const coverPicture =
				cover && (options.startWithCover || codec)
					? await this.renderCover({ size })
					: null;
			const frames: ExportFrames = {
				renderer: new CanvasRenderer({ ...canvasSize, fps, outputSize: size }),
				rootNode: buildScene({
					tracks,
					mediaAssets,
					duration,
					canvasSize,
					background: isTransparent
						? background
						: getOpaqueBackground({ background }),
				}),
				range,
				cover: options.startWithCover ? coverPicture : null,
			};
			if (format === "gif" || !codec) {
				const blob = await writeGif({ frames, job, isTransparent });
				return { success: true, blob };
			}

			const bitrate =
				options.bitrate ??
				getVideoBitrate({
					size,
					fps: frameRateToFloat(fps),
					codec,
					quality,
				});
			if (!(await canEncodeVideo(codec, { ...size, bitrate }))) {
				return {
					success: false,
					error: `This browser can't write ${CODEC_LABELS[codec]} at ${size.width} × ${size.height}. Try another codec or a smaller resolution.`,
				};
			}
			const blob = await writeVideo({
				frames,
				job,
				format,
				codec,
				bitrate,
				hasAlpha: isTransparent,
				audio,
				audioBitrate,
				coverArt: coverPicture && (await toJpeg(coverPicture)),
				expectedBytes: estimateVideoBytes({ seconds, bitrate, audioBitrate }),
			});
			return { success: true, blob };
		} catch (error) {
			if (error instanceof ExportCancelled) {
				return { success: false, cancelled: true };
			}
			console.error("Export failed:", error);
			return {
				success: false,
				error: error instanceof Error ? error.message : "Unknown export error",
			};
		}
	}

	subscribe(listener: () => void): () => void {
		this.listeners.add(listener);
		return () => this.listeners.delete(listener);
	}

	private notify(): void {
		this.listeners.forEach((fn) => {
			fn();
		});
	}
}
