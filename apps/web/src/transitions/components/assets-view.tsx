"use client";

import { useCallback, useEffect, useRef } from "react";
import { toast } from "sonner";
import { DraggableItem } from "@/components/editor/panels/assets/draggable-item";
import { PanelView } from "@/components/editor/panels/assets/views/base-panel";
import { useEditor } from "@/editor/use-editor";
import { getVideoTracks } from "@/timeline/video-tracks";
import {
	buildTransition,
	findNearestJoinOnTracks,
	NO_JOIN_MESSAGE,
	TRANSITION_CATEGORIES,
	TRANSITIONS,
	type TransitionDefinition,
} from "@/transitions";
import {
	TRANSITION_PREVIEW_HEIGHT,
	TRANSITION_PREVIEW_WIDTH,
	transitionPreviewService,
} from "@/transitions/preview";

const PREVIEW_LOOP_MS = 1400;
/** Share of the loop spent moving; the rest holds so the result is readable. */
const PREVIEW_ACTIVE_SHARE = 0.7;
const PREVIEW_STILL_PROGRESS = 0.42;

export function TransitionsView() {
	return (
		<PanelView title="Transitions">
			<div className="flex flex-col gap-4 pb-4">
				{TRANSITION_CATEGORIES.map((category) => (
					<section key={category.id} className="flex flex-col gap-2">
						<h3 className="text-muted-foreground px-0.5 text-xs font-medium">
							{category.name}
						</h3>
						<div
							className="grid gap-2"
							style={{
								gridTemplateColumns: "repeat(auto-fill, minmax(96px, 1fr))",
							}}
						>
							{TRANSITIONS.filter(
								(transition) => transition.category === category.id,
							).map((transition) => (
								<TransitionItem key={transition.type} transition={transition} />
							))}
						</div>
					</section>
				))}
			</div>
		</PanelView>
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
			preview={<TransitionThumbnail transition={transition} />}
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

/** A still frame that plays the transition while hovered. */
function TransitionThumbnail({
	transition: { type },
}: {
	transition: TransitionDefinition;
}) {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const frameRef = useRef(0);

	const draw = useCallback(
		({ progress }: { progress: number }) => {
			const target = canvasRef.current;
			if (!target) return;
			transitionPreviewService
				.render({ type, progress, target })
				.catch((error) => {
					console.warn("Failed to render transition preview", { type, error });
				});
		},
		[type],
	);

	const stop = () => {
		cancelAnimationFrame(frameRef.current);
		draw({ progress: PREVIEW_STILL_PROGRESS });
	};

	const play = () => {
		cancelAnimationFrame(frameRef.current);
		const startedAt = performance.now();
		const tick = (now: number) => {
			const loop = ((now - startedAt) % PREVIEW_LOOP_MS) / PREVIEW_LOOP_MS;
			draw({ progress: Math.max(0, Math.min(1, loop / PREVIEW_ACTIVE_SHARE)) });
			frameRef.current = requestAnimationFrame(tick);
		};
		frameRef.current = requestAnimationFrame(tick);
	};

	useEffect(() => {
		draw({ progress: PREVIEW_STILL_PROGRESS });
		return () => cancelAnimationFrame(frameRef.current);
	}, [draw]);

	return (
		<canvas
			ref={canvasRef}
			width={TRANSITION_PREVIEW_WIDTH}
			height={TRANSITION_PREVIEW_HEIGHT}
			className="size-full"
			onPointerEnter={play}
			onPointerLeave={stop}
		/>
	);
}
