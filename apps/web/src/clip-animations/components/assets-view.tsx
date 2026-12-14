"use client";

import { toast } from "sonner";
import {
	type AnimationSide,
	buildClipAnimation,
	type ClipAnimationDefinition,
	findNearestClip,
	NO_CLIP_MESSAGE,
	searchClipAnimations,
} from "@/clip-animations";
import { clipAnimationPreviewService } from "@/clip-animations/preview";
import { getAnimationKey } from "@/clip-animations/renderer";
import { useAssetsPanelStore } from "@/components/editor/panels/assets/assets-panel-store";
import { DraggableItem } from "@/components/editor/panels/assets/draggable-item";
import type { EditorCore } from "@/core";
import { useEditor } from "@/editor/use-editor";
import type { ElementRef } from "@/timeline";
import { getAnimatableTracks } from "@/timeline/video-tracks";
import { TRANSITION_CATEGORIES } from "@/transitions";
import {
	LookGallery,
	LookThumbnail,
} from "@/transitions/components/look-gallery";
import { cn } from "@/utils/ui";

const SIDES: { side: AnimationSide; name: string }[] = [
	{ side: "in", name: "In" },
	{ side: "out", name: "Out" },
];

/** Where the thumbnails stop: far enough to tell them apart. */
const STILL_PROGRESS: Record<AnimationSide, number> = { in: 0.4, out: 0.55 };

export function AnimationsView() {
	const side = useAssetsPanelStore((state) => state.animationSide);
	const setSide = useAssetsPanelStore((state) => state.setAnimationSide);

	return (
		<LookGallery
			key={side}
			noun="animations"
			categories={TRANSITION_CATEGORIES}
			search={({ query }) => searchClipAnimations({ side, query })}
			renderLook={(animation) => (
				<AnimationItem key={animation.type} animation={animation} />
			)}
			header={
				<div className="bg-accent flex rounded-md p-0.5">
					{SIDES.map((option) => (
						<button
							key={option.side}
							type="button"
							aria-pressed={side === option.side}
							onClick={() => setSide(option.side)}
							className={cn(
								"flex-1 cursor-pointer rounded-sm py-1 text-xs font-medium",
								side === option.side
									? "bg-background text-foreground shadow-sm"
									: "text-muted-foreground hover:text-foreground",
							)}
						>
							{option.name}
						</button>
					))}
				</div>
			}
		/>
	);
}

/** The selected clips, or else the one at the playhead. */
function getTargetClips({ editor }: { editor: EditorCore }): ElementRef[] {
	const tracks = getAnimatableTracks({
		tracks: editor.scenes.getActiveScene().tracks,
	});
	const selected = editor.selection
		.getSelectedElements()
		.filter(({ trackId, elementId }) =>
			tracks.some(
				(track) =>
					track.id === trackId &&
					track.elements.some((element) => element.id === elementId),
			),
		);
	if (selected.length > 0) return selected;
	const nearest = findNearestClip<(typeof tracks)[number]["elements"][number]>({
		tracks,
		time: editor.playback.getCurrentTime(),
	});
	return nearest
		? [{ trackId: nearest.trackId, elementId: nearest.clip.id }]
		: [];
}

function AnimationItem({ animation }: { animation: ClipAnimationDefinition }) {
	const editor = useEditor();
	const { side, type, name } = animation;

	const apply = () => {
		const clips = getTargetClips({ editor });
		if (clips.length === 0) {
			toast.info(NO_CLIP_MESSAGE);
			return;
		}
		editor.timeline.setClipAnimation({
			clips,
			side,
			animation: buildClipAnimation({ side, type }),
		});
	};

	return (
		<DraggableItem
			name={name}
			preview={
				<LookThumbnail
					service={clipAnimationPreviewService}
					lookKey={getAnimationKey({ side, type })}
					stillProgress={STILL_PROGRESS[side]}
				/>
			}
			dragData={{
				id: `${side}:${type}`,
				name,
				type: "animation",
				side,
				animationType: type,
			}}
			onAddToTimeline={apply}
			aspectRatio={16 / 9}
			isRounded
			variant="card"
			containerClassName="w-full"
		/>
	);
}
