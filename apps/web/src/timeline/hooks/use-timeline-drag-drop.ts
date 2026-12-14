import { useEffect, useReducer, useState, type RefObject } from "react";
import { useEditor } from "@/editor/use-editor";
import { useCommittedRef } from "@/hooks/use-committed-ref";
import { toast } from "sonner";
import { useTimelineStore } from "@/timeline/timeline-store";
import { buildClipAnimation, NO_CLIP_MESSAGE } from "@/clip-animations";
import { applyFilter } from "@/color/targets";
import { loadFonts } from "@/fonts/google-fonts";
import { buildTextAnimation } from "@/text-styles/animations";
import { makeLibrarySound } from "@/sounds/library/library";
import { applyEffect } from "@/text-styles/edit";
import {
	buildTemplateDraft,
	getTemplateFonts,
	getTextEffect,
	getTextTemplate,
} from "@/text-styles/presets";
import { getTextTracks } from "@/text-styles/targets";
import { buildTransition, NO_JOIN_MESSAGE } from "@/transitions";
import {
	DragDropController,
	type DragDropConfig,
} from "@/timeline/controllers/drag-drop-controller";

interface UseTimelineDragDropProps {
	containerRef: RefObject<HTMLDivElement | null>;
	headerRef?: RefObject<HTMLElement | null>;
	tracksScrollRef?: RefObject<HTMLDivElement | null>;
	zoomLevel: number;
}

export function useTimelineDragDrop({
	containerRef,
	headerRef,
	tracksScrollRef,
	zoomLevel,
}: UseTimelineDragDropProps) {
	const editor = useEditor();

	const config: DragDropConfig = {
		zoomLevel,
		getContainerEl: () => containerRef.current,
		getHeaderEl: () => headerRef?.current ?? null,
		getTracksScrollEl: () => tracksScrollRef?.current ?? null,
		getActiveProjectFps: () => editor.project.getActive()?.settings.fps ?? null,
		getActiveProjectId: () =>
			editor.project.getActiveOrNull()?.metadata.id ?? null,
		getSceneTracks: () => editor.scenes.getActiveScene().tracks,
		getCurrentPlayheadTime: () => editor.playback.getCurrentTime(),
		getMediaAssets: () => editor.media.getAssets(),
		dragSource: editor.timeline.dragSource,
		addMediaAsset: (args) => editor.media.addMediaAsset(args),
		executeCommand: (command) => editor.command.execute({ command }),
		insertElement: (args) => editor.timeline.insertElement(args),
		addClipEffect: (args) => editor.timeline.addClipEffect(args),
		applyFilter: ({ filterType, ...clip }) =>
			applyFilter({ editor, clips: [clip], type: filterType }),
		isSnappingEnabled: () => useTimelineStore.getState().snappingEnabled,
		applyTransition: ({ trackId, elementId, transitionType }) =>
			editor.timeline.addTransition({
				trackId,
				elementId,
				transition: buildTransition({ type: transitionType }),
			}),
		rejectTransition: () => toast.info(NO_JOIN_MESSAGE),
		applyAnimation: ({ trackId, elementId, side, animationType }) =>
			editor.timeline.setClipAnimation({
				clips: [{ trackId, elementId }],
				side,
				animation: buildClipAnimation({ side, type: animationType }),
			}),
		rejectAnimation: () => toast.info(NO_CLIP_MESSAGE),
		applyTextEffect: ({ trackId, elementId, effectType }) => {
			const effect = getTextEffect(effectType)?.look;
			const element = getTextTracks({
				tracks: editor.scenes.getActiveScene().tracks,
			})
				.flatMap((track) => track.elements)
				.find(({ id }) => id === elementId);
			if (!effect || !element) return;
			editor.timeline.updateElements({
				updates: [
					{
						trackId,
						elementId,
						patch: { look: applyEffect({ look: element.look, effect }) },
					},
				],
			});
		},
		applyTextAnimation: ({ trackId, elementId, side, animationType }) =>
			editor.timeline.setTextAnimation({
				texts: [{ trackId, elementId }],
				side,
				animation: buildTextAnimation({ side, type: animationType }),
			}),
		rejectTextStyle: () =>
			toast.info("That goes on a text. Add one to the timeline first."),
		makeSound: ({ soundKey }) =>
			makeLibrarySound({ editor, key: soundKey }),
		buildTemplate: async ({ templateType }) => {
			const template = getTextTemplate(templateType);
			if (!template) throw new Error(`Unknown template '${templateType}'`);
			await loadFonts({ families: getTemplateFonts(template) });
			const { canvasSize } = editor.project.getActive().settings;
			return buildTemplateDraft({ template, canvasSize });
		},
	};
	const configRef = useCommittedRef(config);
	const [controller] = useState(() => new DragDropController({ configRef }));

	const [, rerender] = useReducer((n: number) => n + 1, 0);
	useEffect(() => controller.subscribe(rerender), [controller]);
	useEffect(() => () => controller.destroy(), [controller]);

	return {
		isDragOver: controller.isDragOver,
		dropTarget: controller.dropTarget,
		dragElementType: controller.dragElementType,
		dragProps: {
			onDragEnter: controller.onDragEnter,
			onDragOver: controller.onDragOver,
			onDragLeave: controller.onDragLeave,
			onDrop: controller.onDrop,
		},
	};
}
