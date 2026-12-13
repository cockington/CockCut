"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { DraggableItem } from "@/components/editor/panels/assets/draggable-item";
import { Input } from "@/components/ui/input";
import { useEditor } from "@/editor/use-editor";
import { getVideoTracks } from "@/timeline/video-tracks";
import {
	buildTransition,
	findNearestJoinOnTracks,
	NO_JOIN_MESSAGE,
	TRANSITION_CATEGORIES,
	searchTransitions,
	type TransitionCategory,
	type TransitionDefinition,
} from "@/transitions";
import {
	TRANSITION_PREVIEW_HEIGHT,
	TRANSITION_PREVIEW_WIDTH,
	transitionPreviewService,
} from "@/transitions/preview";
import { cn } from "@/utils/ui";

const PREVIEW_LOOP_MS = 1400;
/** Share of the loop spent moving; the rest holds so the result is readable. */
const PREVIEW_ACTIVE_SHARE = 0.7;
const PREVIEW_STILL_PROGRESS = 0.42;

export function TransitionsView() {
	const [query, setQuery] = useState("");
	const [selected, setSelected] = useState<TransitionCategory | null>(null);

	const matches = searchTransitions({ query });
	const sections = TRANSITION_CATEGORIES.filter(
		({ id }) => selected === null || selected === id,
	)
		.map((category) => ({
			...category,
			transitions: matches.filter(
				(transition) => transition.category === category.id,
			),
		}))
		.filter(({ transitions }) => transitions.length > 0);

	return (
		<div className="flex h-full flex-col pt-2">
			<div className="flex shrink-0 flex-col gap-2 border-b px-2 pb-2">
				<Input
					size="sm"
					placeholder="Search transitions..."
					aria-label="Search transitions"
					value={query}
					onChange={(event) => setQuery(event.target.value)}
					showClearIcon
					onClear={() => setQuery("")}
					containerClassName="w-full"
				/>
				<div className="flex flex-wrap gap-1">
					<CategoryChip
						name="All"
						isSelected={selected === null}
						onSelect={() => setSelected(null)}
					/>
					{TRANSITION_CATEGORIES.map(({ id, name }) => (
						<CategoryChip
							key={id}
							name={name}
							isSelected={selected === id}
							onSelect={() => setSelected(id)}
						/>
					))}
				</div>
			</div>
			<div
				key={selected ?? "all"}
				className="scrollbar-hidden min-h-0 flex-1 overflow-y-auto px-2 pt-2"
			>
				<div className="flex flex-col gap-4 pb-4">
					{sections.length === 0 && (
						<p className="text-muted-foreground py-8 text-center text-sm">
							No transitions found
						</p>
					)}
					{sections.map(({ id, name, transitions }) => (
						<section key={id} className="flex flex-col gap-2">
							<h3 className="text-muted-foreground px-0.5 text-xs font-medium">
								{name} ({transitions.length})
							</h3>
							<div
								className="grid gap-2"
								style={{
									gridTemplateColumns: "repeat(auto-fill, minmax(68px, 1fr))",
								}}
							>
								{transitions.map((transition) => (
									<TransitionItem
										key={transition.type}
										transition={transition}
									/>
								))}
							</div>
						</section>
					))}
				</div>
			</div>
		</div>
	);
}

function CategoryChip({
	name,
	isSelected,
	onSelect,
}: {
	name: string;
	isSelected: boolean;
	onSelect: () => void;
}) {
	return (
		<button
			type="button"
			aria-pressed={isSelected}
			onClick={onSelect}
			className={cn(
				"cursor-pointer rounded-full px-2 py-0.5 text-xs",
				isSelected
					? "bg-primary text-primary-foreground"
					: "bg-accent text-muted-foreground hover:text-foreground",
			)}
		>
			{name}
		</button>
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

	// With hundreds of transitions, only those on screen get compiled and drawn.
	useEffect(() => {
		const target = canvasRef.current;
		if (!target) return;
		let isVisible = false;
		let isDrawn = false;
		const observer = new IntersectionObserver(([entry]) => {
			isVisible = entry.isIntersecting;
			if (!isVisible || isDrawn) return;
			transitionPreviewService
				.renderStill({
					type,
					progress: PREVIEW_STILL_PROGRESS,
					target,
					isWanted: () => {
						const isWanted = isVisible && !isDrawn;
						isDrawn ||= isWanted;
						return isWanted;
					},
				})
				.catch((error) => {
					console.warn("Failed to render transition preview", { type, error });
				});
		});
		observer.observe(target);
		return () => {
			isVisible = false;
			observer.disconnect();
			cancelAnimationFrame(frameRef.current);
		};
	}, [type]);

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
