"use client";

import {
	type ReactNode,
	useCallback,
	useEffect,
	useRef,
	useState,
} from "react";
import { Input } from "@/components/ui/input";
import {
	LOOK_PREVIEW_HEIGHT,
	LOOK_PREVIEW_WIDTH,
	type LookRenderer,
} from "@/transitions/preview";
import { cn } from "@/utils/ui";

const PREVIEW_LOOP_MS = 1400;
/** Share of the loop spent moving; the rest holds so the result is readable. */
const PREVIEW_ACTIVE_SHARE = 0.7;

/** A searchable panel of transitions or animations, grouped by category. */
export function LookGallery<
	TCategory extends string,
	TLook extends { type: string; category: TCategory },
>({
	noun,
	categories,
	search,
	renderLook,
	header,
	minItemWidth = 68,
}: {
	/** Plural, as in "Search transitions...". */
	noun: string;
	categories: readonly { id: TCategory; name: string }[];
	search: (args: { query: string }) => TLook[];
	renderLook: (look: TLook) => ReactNode;
	header?: ReactNode;
	minItemWidth?: number;
}) {
	const [query, setQuery] = useState("");
	const [selected, setSelected] = useState<TCategory | null>(null);

	const listRef = useRef<HTMLDivElement>(null);

	const select = (category: TCategory | null) => {
		setSelected(category);
		listRef.current?.scrollTo({ top: 0 });
	};

	const matches = search({ query });
	const sections = categories
		.filter(({ id }) => selected === null || selected === id)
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
			</div>
			<div
				ref={listRef}
				className="scrollbar-hidden min-h-0 flex-1 overflow-y-auto px-2 pt-2"
			>
				<div className="flex flex-wrap gap-1 pb-3">
					<CategoryChip
						name="All"
						isSelected={selected === null}
						onSelect={() => select(null)}
					/>
					{categories.map(({ id, name }) => (
						<CategoryChip
							key={id}
							name={name}
							isSelected={selected === id}
							onSelect={() => select(id)}
						/>
					))}
				</div>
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
									gridTemplateColumns: `repeat(auto-fill, minmax(${minItemWidth}px, 1fr))`,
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
	loopMs = PREVIEW_LOOP_MS,
	activeShare = PREVIEW_ACTIVE_SHARE,
	scale = 1,
}: {
	service: LookRenderer;
	lookKey: string;
	stillProgress: number;
	loopMs?: number;
	activeShare?: number;
	/** More pixels, for thumbnails with fine detail. */
	scale?: number;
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
			const loop = ((now - startedAt) % loopMs) / loopMs;
			draw({ progress: Math.max(0, Math.min(1, loop / activeShare)) });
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
			width={LOOK_PREVIEW_WIDTH * scale}
			height={LOOK_PREVIEW_HEIGHT * scale}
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
