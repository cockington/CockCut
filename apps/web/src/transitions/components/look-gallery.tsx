"use client";

import {
	type ReactNode,
	useCallback,
	useEffect,
	useRef,
	useState,
} from "react";
import { Input } from "@/components/ui/input";
import { TRANSITION_CATEGORIES, type TransitionCategory } from "@/transitions";
import {
	LOOK_PREVIEW_HEIGHT,
	LOOK_PREVIEW_WIDTH,
	type LookPreviewService,
} from "@/transitions/preview";
import { cn } from "@/utils/ui";

const PREVIEW_LOOP_MS = 1400;
/** Share of the loop spent moving; the rest holds so the result is readable. */
const PREVIEW_ACTIVE_SHARE = 0.7;

/** A searchable panel of transitions or animations, grouped by category. */
export function LookGallery<
	TLook extends { type: string; category: TransitionCategory },
>({
	noun,
	search,
	renderLook,
	header,
}: {
	/** Plural, as in "Search transitions...". */
	noun: string;
	search: (args: { query: string }) => TLook[];
	renderLook: (look: TLook) => ReactNode;
	header?: ReactNode;
}) {
	const [query, setQuery] = useState("");
	const [selected, setSelected] = useState<TransitionCategory | null>(null);

	const matches = search({ query });
	const sections = TRANSITION_CATEGORIES.filter(
		({ id }) => selected === null || selected === id,
	)
		.map((category) => ({
			...category,
			looks: matches.filter((look) => look.category === category.id),
		}))
		.filter(({ looks }) => looks.length > 0);

	return (
		<div className="flex h-full flex-col pt-2">
			<div className="flex shrink-0 flex-col gap-2 border-b px-2 pb-2">
				{header}
				<Input
					size="sm"
					placeholder={`Search ${noun}...`}
					aria-label={`Search ${noun}`}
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
							No {noun} found
						</p>
					)}
					{sections.map(({ id, name, looks }) => (
						<section key={id} className="flex flex-col gap-2">
							<h3 className="text-muted-foreground px-0.5 text-xs font-medium">
								{name} ({looks.length})
							</h3>
							<div
								className="grid gap-2"
								style={{
									gridTemplateColumns: "repeat(auto-fill, minmax(68px, 1fr))",
								}}
							>
								{looks.map(renderLook)}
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

/** A still frame that plays the look while hovered. */
export function LookThumbnail({
	service,
	lookKey,
	stillProgress,
}: {
	service: LookPreviewService;
	lookKey: string;
	stillProgress: number;
}) {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const frameRef = useRef(0);

	const draw = useCallback(
		({ progress }: { progress: number }) => {
			const target = canvasRef.current;
			if (!target) return;
			service
				.render({ key: lookKey, progress, target })
				.catch((error) => warnAboutPreview({ lookKey, error }));
		},
		[service, lookKey],
	);

	const stop = () => {
		cancelAnimationFrame(frameRef.current);
		draw({ progress: stillProgress });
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

	// With hundreds of looks, only those on screen get compiled and drawn.
	useEffect(() => {
		const target = canvasRef.current;
		if (!target) return;
		let isVisible = false;
		let isDrawn = false;
		const observer = new IntersectionObserver(([entry]) => {
			isVisible = entry.isIntersecting;
			if (!isVisible || isDrawn) return;
			service
				.renderStill({
					key: lookKey,
					progress: stillProgress,
					target,
					isWanted: () => {
						const isWanted = isVisible && !isDrawn;
						isDrawn ||= isWanted;
						return isWanted;
					},
				})
				.catch((error) => warnAboutPreview({ lookKey, error }));
		});
		observer.observe(target);
		return () => {
			isVisible = false;
			observer.disconnect();
			cancelAnimationFrame(frameRef.current);
		};
	}, [service, lookKey, stillProgress]);

	return (
		<canvas
			ref={canvasRef}
			width={LOOK_PREVIEW_WIDTH}
			height={LOOK_PREVIEW_HEIGHT}
			className="size-full"
			onPointerEnter={play}
			onPointerLeave={stop}
		/>
	);
}

function warnAboutPreview({
	lookKey,
	error,
}: {
	lookKey: string;
	error: unknown;
}) {
	console.warn("Failed to render preview", { lookKey, error });
}
