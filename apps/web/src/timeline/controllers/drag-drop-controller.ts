import type { DragEvent } from "react";
import { processMediaAssets } from "@/media/processing";
import { showMediaUploadToast } from "@/media/upload-toast";
import {
	DEFAULT_NEW_ELEMENT_DURATION,
	toElementDurationTicks,
} from "@/timeline/creation";
import { BASE_TIMELINE_PIXELS_PER_SECOND } from "@/timeline/scale";
import type { FrameRate } from "opencut-wasm";
import {
	buildTextElement,
	buildGraphicElement,
	buildStickerElement,
	buildElementFromMedia,
	buildEffectElement,
	buildGradeLayer,
} from "@/timeline/element-utils";
import { AddTrackCommand, InsertElementCommand } from "@/commands/timeline";
import { BatchCommand } from "@/commands";
import type { Command } from "@/commands/base-command";
import { computeDropTarget, getTrackAtY } from "@/timeline/components/drop-target";
import {
	findSlotAfterClip,
	getAnimatableTracks,
	getVideoTracks,
} from "@/timeline/video-tracks";
import { getElementEdgeSnapPoints } from "@/timeline/element-snap-source";
import {
	getTimelineSnapThresholdInTicks,
	resolveTimelineSnap,
} from "@/timeline/snapping";
import type { TimelineDragSource } from "@/timeline/drag-source";
import type {
	TrackType,
	DropTarget,
	ElementRef,
	ElementType,
	GraphicTrack,
	TextTrack,
	VideoTrack,
	SceneTracks,
	TimelineTrack,
	CreateTimelineElement,
} from "@/timeline";
import type { TimelineDragData } from "@/timeline/drag";
import type { MediaAsset } from "@/media/types";
import type { ProcessedMediaAsset } from "@/media/processing";
import { type AnimationSide, findNearestClip } from "@/clip-animations";
import type { TextAnimationSide } from "@/text-styles/motion";
import type { TextElementDraft } from "@/text-styles/presets";
import { getTextTracks } from "@/text-styles/targets";
import { findNearestJoinOnTracks } from "@/transitions";
import {
	mediaTime,
	roundFrameTime,
	type MediaTime,
	TICKS_PER_SECOND,
} from "@/wasm";

// --- Config ---

export interface DragDropConfig {
	zoomLevel: number;
	getContainerEl: () => HTMLDivElement | null;
	getHeaderEl: () => HTMLElement | null;
	getTracksScrollEl: () => HTMLDivElement | null;
	getActiveProjectFps: () => FrameRate | null;
	getActiveProjectId: () => string | null;
	getSceneTracks: () => SceneTracks;
	getCurrentPlayheadTime: () => MediaTime;
	getMediaAssets: () => MediaAsset[];
	dragSource: TimelineDragSource;
	addMediaAsset: (args: {
		projectId: string;
		asset: ProcessedMediaAsset;
	}) => Promise<MediaAsset | null>;
	executeCommand: (command: Command) => void;
	insertElement: (args: {
		placement: { mode: "explicit"; trackId: string };
		element: CreateTimelineElement;
	}) => void;
	addClipEffect: (args: {
		trackId: string;
		elementId: string;
		effectType: string;
	}) => void;
	applyFilter: (args: ElementRef & { filterType: string }) => void;
	isSnappingEnabled: () => boolean;
	applyTransition: (args: {
		trackId: string;
		elementId: string;
		transitionType: string;
	}) => void;
	/** The transition was dropped with no pair of clips to go between. */
	rejectTransition: () => void;
	applyAnimation: (args: {
		trackId: string;
		elementId: string;
		side: AnimationSide;
		animationType: string;
	}) => void;
	/** The animation was dropped with no clip on the timeline. */
	rejectAnimation: () => void;
	applyTextEffect: (args: ElementRef & { effectType: string }) => void;
	applyTextAnimation: (
		args: ElementRef & { side: TextAnimationSide; animationType: string },
	) => void;
	/** The effect or animation was dropped with no text on the timeline. */
	rejectTextStyle: () => void;
	/** Resolves once the fonts are there, to measure the text with them. */
	makeSound: (args: { soundKey: string }) => Promise<MediaAsset | null>;
	buildTemplate: (args: { templateType: string }) => Promise<TextElementDraft>;
}

export interface DragDropConfigRef {
	readonly current: DragDropConfig;
}

/** Wider than for clips already on the timeline: the drag image hides the spot. */
const ASSET_SNAP_THRESHOLD_PX = 20;

// --- State ---

interface DragOverState {
	kind: "over";
	dropTarget: DropTarget | null;
	elementType: ElementType | null;
}

type DragDropState = { kind: "idle" } | DragOverState;

interface TimelineCoords {
	mouseX: number;
	mouseY: number;
}

// --- Pure helpers ---

type AnimatedTrack = VideoTrack | TextTrack | GraphicTrack;
type AnimatedElement = AnimatedTrack["elements"][number];

/** These attach to clips; everything else becomes a timeline element. */
type AttachedDragData = Extract<
	TimelineDragData,
	{ type: "transition" | "animation" | "text-effect" | "text-animation" }
>;
type ElementDragData = Exclude<TimelineDragData, AttachedDragData>;

function isAttachedDrag(
	dragData: TimelineDragData,
): dragData is AttachedDragData {
	return (
		dragData.type === "transition" ||
		dragData.type === "animation" ||
		dragData.type === "text-effect" ||
		dragData.type === "text-animation"
	);
}

function elementTypeFromDrag({
	dragData,
}: {
	dragData: ElementDragData;
}): ElementType {
	switch (dragData.type) {
		case "text":
			return "text";
		case "graphic":
			return "graphic";
		case "sticker":
			return "sticker";
		case "effect":
			return "effect";
		case "media":
			return dragData.mediaType;
		case "sound":
			return "audio";
	}
}

function getTargetElementTypesForDrag({
	dragData,
}: {
	dragData: ElementDragData;
}): string[] | undefined {
	if (dragData.type === "effect") return dragData.targetElementTypes;
	return undefined;
}

function getDurationForDrag({
	dragData,
	mediaAssets,
}: {
	dragData: TimelineDragData;
	mediaAssets: MediaAsset[];
}): MediaTime {
	if (dragData.type === "sound") {
		return toElementDurationTicks({ seconds: dragData.seconds });
	}
	if (dragData.type !== "media") return DEFAULT_NEW_ELEMENT_DURATION;
	const media = mediaAssets.find((asset) => asset.id === dragData.id);
	return toElementDurationTicks({ seconds: media?.duration });
}

function orderedTracks({
	sceneTracks,
}: {
	sceneTracks: SceneTracks;
}): TimelineTrack[] {
	return [...sceneTracks.overlay, sceneTracks.main, ...sceneTracks.audio];
}

// --- Controller ---

export class DragDropController {
	private state: DragDropState = { kind: "idle" };
	private enterCount = 0;
	private readonly subscribers = new Set<() => void>();
	private readonly configRef: DragDropConfigRef;

	constructor(deps: { configRef: DragDropConfigRef }) {
		this.configRef = deps.configRef;
		this.onDragEnter = this.onDragEnter.bind(this);
		this.onDragOver = this.onDragOver.bind(this);
		this.onDragLeave = this.onDragLeave.bind(this);
		this.onDrop = this.onDrop.bind(this);
	}

	private get config(): DragDropConfig {
		return this.configRef.current;
	}

	get isDragOver(): boolean {
		return this.state.kind !== "idle";
	}

	get dropTarget(): DropTarget | null {
		return this.state.kind === "over" ? this.state.dropTarget : null;
	}

	get dragElementType(): ElementType | null {
		return this.state.kind === "over" ? this.state.elementType : null;
	}

	subscribe(fn: () => void): () => void {
		this.subscribers.add(fn);
		return () => this.subscribers.delete(fn);
	}

	destroy(): void {
		this.subscribers.clear();
	}

	// --- Drag event handlers (bound, stable, passed as React props) ---

	onDragEnter(event: DragEvent): void {
		event.preventDefault();
		const hasAsset = this.config.dragSource.isActive();
		const hasFiles = event.dataTransfer.types.includes("Files");
		if (!hasAsset && !hasFiles) return;

		this.enterCount += 1;
		if (this.state.kind === "idle") {
			this.setOver({ dropTarget: null, elementType: null });
		}
	}

	onDragOver(event: DragEvent): void {
		event.preventDefault();

		const coords = this.getMouseTimelineCoords({ event });
		if (!coords) return;

		const dragData = this.config.dragSource.getActive();
		const hasFiles = event.dataTransfer.types.includes("Files");
		const isExternal = hasFiles && !dragData;

		if (!dragData) {
			if (hasFiles && isExternal) {
				this.setOver({ dropTarget: null, elementType: null });
			}
			return;
		}

		if (isAttachedDrag(dragData)) {
			this.setOver({
				dropTarget: this.getAttachedDropTarget({ dragData, coords }),
				elementType: null,
			});
			event.dataTransfer.dropEffect = "copy";
			return;
		}

		const elementType = elementTypeFromDrag({ dragData });
		const duration = getDurationForDrag({
			dragData,
			mediaAssets: this.config.getMediaAssets(),
		});
		const targetElementTypes = getTargetElementTypesForDrag({ dragData });

		const sceneTracks = this.config.getSceneTracks();
		const snappedStart =
			(dragData.type === "media"
				? this.getSlotAfterHoveredClip({ coords, duration, tracks: sceneTracks })
				: null) ??
			this.getSnappedStart({
				mouseX: coords.mouseX,
				duration,
				tracks: sceneTracks,
			});
		const target = computeDropTarget({
			elementType,
			mouseX: coords.mouseX,
			mouseY: coords.mouseY,
			tracks: sceneTracks,
			playheadTime: this.config.getCurrentPlayheadTime(),
			isExternalDrop: isExternal,
			startTimeOverride: snappedStart ?? undefined,
			elementDuration: duration,
			pixelsPerSecond: BASE_TIMELINE_PIXELS_PER_SECOND,
			zoomLevel: this.config.zoomLevel,
			targetElementTypes,
		});

		const fps = this.config.getActiveProjectFps();
		// Rounding a snapped position to a frame would reopen a tiny gap.
		if (fps && target.xPosition !== snappedStart) {
			target.xPosition = roundFrameTime({ time: target.xPosition, fps });
		}

		this.setOver({ dropTarget: target, elementType });
		event.dataTransfer.dropEffect = "copy";
	}

	onDragLeave(event: DragEvent): void {
		event.preventDefault();
		if (this.enterCount === 0) return;
		this.enterCount -= 1;
		if (this.enterCount === 0) {
			this.setIdle();
		}
	}

	onDrop(event: DragEvent): void {
		event.preventDefault();
		this.enterCount = 0;

		const dragData = this.config.dragSource.getActive();
		const hasFiles = event.dataTransfer.files?.length > 0;
		if (!dragData && !hasFiles) return;

		// Transitions and animations are aimed at the drop point itself: a stray
		// dragleave just before the drop can have cleared the hover state.
		const attached = dragData && isAttachedDrag(dragData) ? dragData : null;
		const dropCoords = attached ? this.getMouseTimelineCoords({ event }) : null;
		const currentTarget =
			attached && dropCoords
				? this.getAttachedDropTarget({ dragData: attached, coords: dropCoords })
				: this.dropTarget;
		this.setIdle();

		try {
			if (dragData) {
				if (!currentTarget) {
					if (dragData.type === "transition") this.config.rejectTransition();
					if (dragData.type === "animation") this.config.rejectAnimation();
					if (
						dragData.type === "text-effect" ||
						dragData.type === "text-animation"
					) {
						this.config.rejectTextStyle();
					}
					return;
				}
				this.executeAssetDrop({ target: currentTarget, dragData });
				return;
			}

			const coords = this.getMouseTimelineCoords({ event });
			if (!coords) return;
			this.executeFileDrop({
				files: Array.from(event.dataTransfer.files),
				mouseX: coords.mouseX,
				mouseY: coords.mouseY,
			}).catch((error) => {
				console.error("Failed to process file drop:", error);
			});
		} catch (error) {
			console.error("Failed to process drop:", error);
		}
	}

	// --- Private ---

	private setOver(state: {
		dropTarget: DropTarget | null;
		elementType: ElementType | null;
	}): void {
		this.state = { kind: "over", ...state };
		this.notify();
	}

	private setIdle(): void {
		this.state = { kind: "idle" };
		this.notify();
	}

	private notify(): void {
		for (const fn of this.subscribers) fn();
	}

	private getMouseTimelineCoords({
		event,
	}: {
		event: DragEvent;
	}): TimelineCoords | null {
		const scrollContainer = this.config.getTracksScrollEl();
		const referenceRect =
			scrollContainer?.getBoundingClientRect() ??
			this.config.getContainerEl()?.getBoundingClientRect();
		if (!referenceRect) return null;

		const scrollLeft = scrollContainer?.scrollLeft ?? 0;
		const scrollTop = scrollContainer?.scrollTop ?? 0;
		const headerHeight =
			this.config.getHeaderEl()?.getBoundingClientRect().height ?? 0;

		return {
			mouseX: event.clientX - referenceRect.left + scrollLeft,
			mouseY: event.clientY - referenceRect.top + scrollTop - headerHeight,
		};
	}

	/** Dropping a clip on another one puts it right after, not on a new track. */
	private getSlotAfterHoveredClip({
		coords,
		duration,
		tracks,
	}: {
		coords: TimelineCoords;
		duration: MediaTime;
		tracks: SceneTracks;
	}): MediaTime | null {
		const ordered = orderedTracks({ sceneTracks: tracks });
		const hovered = getTrackAtY({ mouseY: coords.mouseY, tracks: ordered });
		const track = hovered && ordered[hovered.trackIndex];
		if (track?.type !== "video") return null;
		return findSlotAfterClip({
			elements: track.elements,
			time:
				(coords.mouseX /
					(BASE_TIMELINE_PIXELS_PER_SECOND * this.config.zoomLevel)) *
				TICKS_PER_SECOND,
			duration,
		});
	}

	/** Where the dragged item would start if its nearer end snapped to a clip. */
	private getSnappedStart({
		mouseX,
		duration,
		tracks,
	}: {
		mouseX: number;
		duration: MediaTime;
		tracks: SceneTracks;
	}): MediaTime | null {
		if (!this.config.isSnappingEnabled()) return null;
		const { zoomLevel } = this.config;
		const start = mediaTime({
			ticks: Math.round(
				Math.max(0, mouseX / (BASE_TIMELINE_PIXELS_PER_SECOND * zoomLevel)) *
					TICKS_PER_SECOND,
			),
		});
		const snapPoints = getElementEdgeSnapPoints({ tracks });
		const maxSnapDistance = getTimelineSnapThresholdInTicks({
			zoomLevel,
			snapThresholdPx: ASSET_SNAP_THRESHOLD_PX,
		});
		const atStart = resolveTimelineSnap({
			targetTime: start,
			snapPoints,
			maxSnapDistance,
		});
		const atEnd = resolveTimelineSnap({
			targetTime: mediaTime({ ticks: start + duration }),
			snapPoints,
			maxSnapDistance,
		});
		if (atStart.snapPoint && atStart.snapDistance <= atEnd.snapDistance) {
			return atStart.snappedTime;
		}
		const fromEnd = atEnd.snappedTime - duration;
		return atEnd.snapPoint && fromEnd >= 0
			? mediaTime({ ticks: fromEnd })
			: null;
	}

	/** The closest join on the track under the pointer, or else on any track. */
	private getTransitionDropTarget({
		mouseX,
		mouseY,
	}: TimelineCoords): DropTarget | null {
		const sceneTracks = this.config.getSceneTracks();
		const tracks = orderedTracks({ sceneTracks });
		const videoTracks = getVideoTracks({ tracks: sceneTracks });
		const pointerTime =
			(mouseX / (BASE_TIMELINE_PIXELS_PER_SECOND * this.config.zoomLevel)) *
			TICKS_PER_SECOND;
		const hovered = getTrackAtY({ mouseY, tracks });
		const hoveredId = hovered && tracks[hovered.trackIndex].id;
		const nearest =
			findNearestJoinOnTracks({
				tracks: videoTracks.filter((track) => track.id === hoveredId),
				time: pointerTime,
			}) ?? findNearestJoinOnTracks({ tracks: videoTracks, time: pointerTime });
		if (!nearest) return null;
		const { trackId, join } = nearest;
		return {
			trackIndex: tracks.findIndex((track) => track.id === trackId),
			isNewTrack: false,
			insertPosition: null,
			xPosition: join.time,
			targetElement: { trackId, elementId: join.to.id },
		};
	}

	private getAttachedDropTarget({
		dragData,
		coords,
	}: {
		dragData: AttachedDragData;
		coords: TimelineCoords;
	}): DropTarget | null {
		if (dragData.type === "transition") {
			return this.getTransitionDropTarget(coords);
		}
		const sceneTracks = this.config.getSceneTracks();
		return this.getClipDropTarget({
			coords,
			tracks:
				dragData.type === "animation"
					? getAnimatableTracks({ tracks: sceneTracks })
					: getTextTracks({ tracks: sceneTracks }),
			isAtEnd: "side" in dragData && dragData.side === "out",
		});
	}

	/** The closest clip on the track under the pointer, or else on any track. */
	private getClipDropTarget({
		coords: { mouseX, mouseY },
		tracks: clipTracks,
		isAtEnd,
	}: {
		coords: TimelineCoords;
		tracks: AnimatedTrack[];
		isAtEnd: boolean;
	}): DropTarget | null {
		const sceneTracks = this.config.getSceneTracks();
		const tracks = orderedTracks({ sceneTracks });
		const time =
			(mouseX / (BASE_TIMELINE_PIXELS_PER_SECOND * this.config.zoomLevel)) *
			TICKS_PER_SECOND;
		const hovered = getTrackAtY({ mouseY, tracks });
		const hoveredId = hovered && tracks[hovered.trackIndex].id;
		const nearest =
			findNearestClip<AnimatedElement>({
				tracks: clipTracks.filter((track) => track.id === hoveredId),
				time,
			}) ?? findNearestClip<AnimatedElement>({ tracks: clipTracks, time });
		if (!nearest) return null;
		const { trackId, clip } = nearest;
		return {
			trackIndex: tracks.findIndex((track) => track.id === trackId),
			isNewTrack: false,
			insertPosition: null,
			xPosition: mediaTime({
				ticks: clip.startTime + (isAtEnd ? clip.duration : 0),
			}),
			targetElement: { trackId, elementId: clip.id },
		};
	}

	// Shared insertion logic — new track vs existing track.
	private insertAtTarget({
		element,
		target,
		trackType,
	}: {
		element: CreateTimelineElement;
		target: DropTarget;
		trackType: TrackType;
	}): void {
		if (target.isNewTrack) {
			const addTrackCmd = new AddTrackCommand({
				type: trackType,
				index: target.trackIndex,
			});
			this.config.executeCommand(
				new BatchCommand([
					addTrackCmd,
					new InsertElementCommand({
						element,
						placement: { mode: "explicit", trackId: addTrackCmd.getTrackId() },
					}),
				]),
			);
			return;
		}

		const tracks = orderedTracks({ sceneTracks: this.config.getSceneTracks() });
		const track = tracks[target.trackIndex];
		if (!track) return;
		this.config.insertElement({
			placement: { mode: "explicit", trackId: track.id },
			element,
		});
	}

	private executeAssetDrop({
		target,
		dragData,
	}: {
		target: DropTarget;
		dragData: TimelineDragData;
	}): void {
		switch (dragData.type) {
			case "text":
				this.executeTextDrop({ target, dragData });
				return;
			case "graphic":
				this.executeGraphicDrop({ target, dragData });
				return;
			case "sticker":
				this.executeStickerDrop({ target, dragData });
				return;
			case "effect":
				this.executeEffectDrop({ target, dragData });
				return;
			case "media":
				this.executeMediaDrop({ target, dragData });
				return;
			case "sound":
				this.config
					.makeSound({ soundKey: dragData.id })
					.then((asset) => {
						if (asset) this.insertMedia({ target, asset });
					})
					.catch((error) => {
						console.error("Failed to add the sound:", error);
					});
				return;
			case "transition":
				if (target.targetElement) {
					this.config.applyTransition({
						...target.targetElement,
						transitionType: dragData.transitionType,
					});
				}
				return;
			case "animation":
				if (target.targetElement) {
					this.config.applyAnimation({
						...target.targetElement,
						side: dragData.side,
						animationType: dragData.animationType,
					});
				}
				return;
			case "text-effect":
				if (target.targetElement) {
					this.config.applyTextEffect({
						...target.targetElement,
						effectType: dragData.effectType,
					});
				}
				return;
			case "text-animation":
				if (target.targetElement) {
					this.config.applyTextAnimation({
						...target.targetElement,
						side: dragData.side,
						animationType: dragData.animationType,
					});
				}
				return;
		}
	}

	private executeTextDrop({
		target,
		dragData,
	}: {
		target: DropTarget;
		dragData: Extract<TimelineDragData, { type: "text" }>;
	}): void {
		const { templateType } = dragData;
		if (templateType) {
			this.config
				.buildTemplate({ templateType })
				.then((raw) => {
					const element = buildTextElement({
						raw,
						startTime: target.xPosition,
					});
					this.insertAtTarget({ element, target, trackType: "text" });
				})
				.catch((error) => {
					console.error("Failed to add the text template:", error);
				});
			return;
		}
		const element = buildTextElement({
			raw: {
				name: dragData.name ?? "",
				params: { content: dragData.content ?? "" },
			},
			startTime: target.xPosition,
		});
		this.insertAtTarget({ element, target, trackType: "text" });
	}

	private executeStickerDrop({
		target,
		dragData,
	}: {
		target: DropTarget;
		dragData: Extract<TimelineDragData, { type: "sticker" }>;
	}): void {
		const element = buildStickerElement({
			stickerId: dragData.stickerId,
			name: dragData.name,
			startTime: target.xPosition,
		});
		this.insertAtTarget({ element, target, trackType: "graphic" });
	}

	private executeGraphicDrop({
		target,
		dragData,
	}: {
		target: DropTarget;
		dragData: Extract<TimelineDragData, { type: "graphic" }>;
	}): void {
		const element = buildGraphicElement({
			definitionId: dragData.definitionId,
			name: dragData.name,
			startTime: target.xPosition,
			params: dragData.params,
		});
		this.insertAtTarget({ element, target, trackType: "graphic" });
	}

	private executeMediaDrop({
		target,
		dragData,
	}: {
		target: DropTarget;
		dragData: Extract<TimelineDragData, { type: "media" }>;
	}): void {
		const mediaAsset = this.config
			.getMediaAssets()
			.find((asset) => asset.id === dragData.id);
		if (mediaAsset) this.insertMedia({ target, asset: mediaAsset });
	}

	private insertMedia({
		target,
		asset,
	}: {
		target: DropTarget;
		asset: MediaAsset;
	}): void {
		const trackType: TrackType = asset.type === "audio" ? "audio" : "video";
		const element = buildElementFromMedia({
			mediaId: asset.id,
			mediaType: asset.type,
			name: asset.name,
			duration: toElementDurationTicks({ seconds: asset.duration }),
			startTime: target.xPosition,
		});
		this.insertAtTarget({ element, target, trackType });
	}

	private executeEffectDrop({
		target,
		dragData,
	}: {
		target: DropTarget;
		dragData: Extract<TimelineDragData, { type: "effect" }>;
	}): void {
		const { filterType } = dragData;
		if (target.targetElement && filterType) {
			this.config.applyFilter({ ...target.targetElement, filterType });
			return;
		}
		if (target.targetElement) {
			this.config.addClipEffect({
				trackId: target.targetElement.trackId,
				elementId: target.targetElement.elementId,
				effectType: dragData.effectType,
			});
			return;
		}

		const element = filterType
			? buildGradeLayer({
					name: dragData.name,
					grade: { filter: { type: filterType, amount: 1 } },
					startTime: target.xPosition,
				})
			: buildEffectElement({
					effectType: dragData.effectType,
					startTime: target.xPosition,
				});

		this.insertAtTarget({ element, target, trackType: "effect" });
	}

	private async executeFileDrop({
		files,
		mouseX,
		mouseY,
	}: {
		files: File[];
		mouseX: number;
		mouseY: number;
	}): Promise<void> {
		const projectId = this.config.getActiveProjectId();
		if (!projectId) return;

		await showMediaUploadToast({
			filesCount: files.length,
			promise: async () => {
				const processedAssets = await processMediaAssets({ files });

				// Sequential on purpose: each iteration reads getSceneTracks()
				// to decide placement (reuse empty main vs new track) and that
				// decision depends on the effects of prior inserts.
				for (const asset of processedAssets) {
					const createdAsset = await this.config.addMediaAsset({
						projectId,
						asset,
					});
					if (!createdAsset) continue;

					const duration = toElementDurationTicks({
						seconds: createdAsset.duration,
					});

					const sceneTracks = this.config.getSceneTracks();
					const currentTime = this.config.getCurrentPlayheadTime();

					const reuseMainTrackId =
						createdAsset.type !== "audio" &&
						sceneTracks.overlay.length === 0 &&
						sceneTracks.audio.length === 0 &&
						sceneTracks.main.elements.length === 0
							? sceneTracks.main.id
							: null;

					if (reuseMainTrackId) {
						this.config.insertElement({
							placement: { mode: "explicit", trackId: reuseMainTrackId },
							element: buildElementFromMedia({
								mediaId: createdAsset.id,
								mediaType: createdAsset.type,
								name: createdAsset.name,
								duration,
								startTime: currentTime,
							}),
						});
						continue;
					}

					const dropTarget = computeDropTarget({
						elementType: createdAsset.type,
						mouseX,
						mouseY,
						tracks: sceneTracks,
						playheadTime: currentTime,
						isExternalDrop: true,
						elementDuration: duration,
						pixelsPerSecond: BASE_TIMELINE_PIXELS_PER_SECOND,
						zoomLevel: this.config.zoomLevel,
					});

					const trackType: TrackType =
						createdAsset.type === "audio" ? "audio" : "video";
					this.insertAtTarget({
						element: buildElementFromMedia({
							mediaId: createdAsset.id,
							mediaType: createdAsset.type,
							name: createdAsset.name,
							duration,
							startTime: dropTarget.xPosition,
						}),
						target: dropTarget,
						trackType,
					});
				}

				return {
					uploadedCount: processedAssets.length,
					assetNames: processedAssets.map((asset) => asset.name),
				};
			},
		});
	}
}
