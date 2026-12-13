"use client";

import { toast } from "sonner";
import { DraggableItem } from "@/components/editor/panels/assets/draggable-item";
import { useEditor } from "@/editor/use-editor";
import { getVideoTracks } from "@/timeline/video-tracks";
import {
	buildTransition,
	findNearestJoinOnTracks,
	NO_JOIN_MESSAGE,
	searchTransitions,
	TRANSITION_CATEGORIES,
	type TransitionDefinition,
} from "@/transitions";
import { transitionPreviewService } from "@/transitions/preview";
import { LookGallery, LookThumbnail } from "./look-gallery";

const STILL_PROGRESS = 0.42;

export function TransitionsView() {
	return (
		<LookGallery
			noun="transitions"
			categories={TRANSITION_CATEGORIES}
			search={searchTransitions}
			renderLook={(transition) => (
				<TransitionItem key={transition.type} transition={transition} />
			)}
		/>
	);
}

function TransitionItem({ transition }: { transition: TransitionDefinition }) {
	const editor = useEditor();

	const applyAtPlayhead = () => {
		const nearest = findNearestJoinOnTracks({
			tracks: getVideoTracks({
				tracks: editor.scenes.getActiveScene().tracks,
			}),
			time: editor.playback.getCurrentTime(),
		});
		if (!nearest) {
			toast.info(NO_JOIN_MESSAGE);
			return;
		}
		editor.timeline.addTransition({
			trackId: nearest.trackId,
			elementId: nearest.join.to.id,
			transition: buildTransition({ type: transition.type }),
		});
	};

	return (
		<DraggableItem
			name={transition.name}
			preview={
				<LookThumbnail
					service={transitionPreviewService}
					lookKey={transition.type}
					stillProgress={STILL_PROGRESS}
				/>
			}
			dragData={{
				id: transition.type,
				name: transition.name,
				type: "transition",
				transitionType: transition.type,
			}}
			onAddToTimeline={applyAtPlayhead}
			aspectRatio={16 / 9}
			isRounded
			variant="card"
			containerClassName="w-full"
		/>
	);
}
