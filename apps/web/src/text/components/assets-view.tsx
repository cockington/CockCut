"use client";

import { toast } from "sonner";
import {
	type TextPanel,
	useAssetsPanelStore,
} from "@/components/editor/panels/assets/assets-panel-store";
import { DraggableItem } from "@/components/editor/panels/assets/draggable-item";
import { Button } from "@/components/ui/button";
import type { EditorCore } from "@/core";
import { useEditor } from "@/editor/use-editor";
import { loadFonts } from "@/fonts/google-fonts";
import {
	buildTextAnimation,
	searchTextAnimations,
	TEXT_ANIMATION_CATEGORIES,
	TEXT_ANIMATIONS,
	type TextAnimationDefinition,
} from "@/text-styles/animations";
import { TEXT_EFFECT_CATEGORIES } from "@/text-styles/catalog/effects";
import { TEXT_TEMPLATE_CATEGORIES } from "@/text-styles/catalog/templates";
import { applyEffect } from "@/text-styles/edit";
import type { TextAnimationSide } from "@/text-styles/motion";
import {
	buildTemplateDraft,
	fitFontSize,
	getTemplateFonts,
	searchTextPresets,
	TEXT_EFFECT_PRESETS,
	TEXT_TEMPLATE_PRESETS,
	type TextEffectPreset,
	type TextElementDraft,
	type TextTemplatePreset,
} from "@/text-styles/presets";
import { getTextPreviewKey, textPreviewService } from "@/text-styles/preview";
import { getTargetTexts } from "@/text-styles/targets";
import { TEXT_ANIMATION_FIELDS } from "@/text-styles/timing";
import { DEFAULTS } from "@/timeline/defaults";
import { buildTextElement } from "@/timeline/element-utils";
import {
	LookGallery,
	LookThumbnail,
} from "@/transitions/components/look-gallery";
import { cn } from "@/utils/ui";
import { mediaTime } from "@/wasm";

const PANELS: { id: TextPanel; name: string }[] = [
	{ id: "templates", name: "Templates" },
	{ id: "effects", name: "Effects" },
	{ id: "in", name: "In" },
	{ id: "out", name: "Out" },
	{ id: "loop", name: "Loop" },
];

/** Where the thumbnails stop: far enough to tell them apart. */
const STILL_PROGRESS: Record<TextAnimationSide, number> = {
	in: 0.45,
	out: 0.5,
	loop: 0.35,
};
const TEMPLATE_STILL = 0.5;
const TEMPLATE_LOOP_MS = 4000;
/** Text needs more pixels than photos to stay readable. */
const THUMBNAIL_SCALE = 2;

export function TextView() {
	const panel = useAssetsPanelStore((state) => state.textPanel);
	const setPanel = useAssetsPanelStore((state) => state.setTextPanel);

	const header = (
		<>
			<DefaultTextButton />
			<div className="bg-accent flex rounded-md p-0.5">
				{PANELS.map(({ id, name }) => (
					<button
						key={id}
						type="button"
						aria-pressed={panel === id}
						onClick={() => setPanel(id)}
						className={cn(
							"flex-auto cursor-pointer rounded-sm px-1 py-1 text-xs font-medium",
							panel === id
								? "bg-background text-foreground shadow-sm"
								: "text-muted-foreground hover:text-foreground",
						)}
					>
						{name}
					</button>
				))}
			</div>
		</>
	);

	if (panel === "templates") {
		return (
			<LookGallery
				key={panel}
				noun="templates"
				categories={TEXT_TEMPLATE_CATEGORIES}
				minItemWidth={100}
				search={({ query }) =>
					searchTextPresets({
						presets: TEXT_TEMPLATE_PRESETS,
						categories: TEXT_TEMPLATE_CATEGORIES,
						query,
					})
				}
				renderLook={(template) => (
					<TemplateItem key={template.type} template={template} />
				)}
				header={header}
			/>
		);
	}
	if (panel === "effects") {
		return (
			<LookGallery
				key={panel}
				noun="effects"
				categories={TEXT_EFFECT_CATEGORIES}
				search={({ query }) =>
					searchTextPresets({
						presets: TEXT_EFFECT_PRESETS,
						categories: TEXT_EFFECT_CATEGORIES,
						query,
					})
				}
				renderLook={(effect) => (
					<EffectItem key={effect.type} effect={effect} />
				)}
				header={header}
			/>
		);
	}
	return (
		<LookGallery
			key={panel}
			noun="animations"
			categories={TEXT_ANIMATION_CATEGORIES.filter(({ id }) =>
				TEXT_ANIMATIONS[panel].some(({ category }) => category === id),
			)}
			search={({ query }) => searchTextAnimations({ side: panel, query })}
			renderLook={(animation) => (
				<AnimationItem key={animation.type} animation={animation} />
			)}
			header={header}
		/>
	);
}

/** Adds a text at the playhead and shows it as it looks once it has entered. */
function insertText({
	editor,
	draft,
}: {
	editor: EditorCore;
	draft: TextElementDraft;
}) {
	const startTime = editor.playback.getCurrentTime();
	editor.timeline.insertElement({
		element: buildTextElement({ raw: draft, startTime }),
		placement: { mode: "auto" },
	});
	// Some loops spell the text out, so halfway there is something to see.
	const shownAfter =
		draft.animationIn?.duration ??
		(draft.animationLoop ? Math.round((draft.duration ?? 0) / 2) : 0);
	if (shownAfter > 0) {
		editor.playback.seek({
			time: mediaTime({ ticks: startTime + shownAfter }),
		});
	}
}

/** A plain text to try an effect or an animation on. */
function buildSampleDraft({
	editor,
}: {
	editor: EditorCore;
}): TextElementDraft {
	const { element } = DEFAULTS.text;
	const { canvasSize } = editor.project.getActive().settings;
	return {
		...element,
		params: {
			...element.params,
			fontSize: fitFontSize({
				fontSize: Number(element.params.fontSize),
				canvasSize,
			}),
		},
	};
}

function DefaultTextButton() {
	const editor = useEditor();
	return (
		<Button
			variant="secondary"
			size="sm"
			className="w-full"
			draggable
			onDragStart={(event) =>
				editor.timeline.dragSource.begin({
					dataTransfer: event.dataTransfer,
					dragData: {
						id: "default-text",
						type: "text",
						name: DEFAULTS.text.element.name,
						content: "Default text",
					},
				})
			}
			onDragEnd={() => editor.timeline.dragSource.end()}
			onClick={() => insertText({ editor, draft: DEFAULTS.text.element })}
		>
			Add plain text
		</Button>
	);
}

function TemplateItem({ template }: { template: TextTemplatePreset }) {
	const editor = useEditor();
	const { type, name } = template;

	const add = async () => {
		// Without its fonts, the text would be measured and drawn with others.
		await loadFonts({ families: getTemplateFonts(template) });
		const { canvasSize } = editor.project.getActive().settings;
		insertText({ editor, draft: buildTemplateDraft({ template, canvasSize }) });
	};

	return (
		<DraggableItem
			name={name}
			preview={
				<LookThumbnail
					service={textPreviewService}
					lookKey={getTextPreviewKey({ kind: "template", type })}
					stillProgress={TEMPLATE_STILL}
					loopMs={TEMPLATE_LOOP_MS}
					activeShare={1}
					scale={THUMBNAIL_SCALE}
				/>
			}
			dragData={{
				id: type,
				name,
				type: "text",
				content: template.text,
				templateType: type,
			}}
			onAddToTimeline={add}
			containerClassName="w-full"
		/>
	);
}

function EffectItem({ effect }: { effect: TextEffectPreset }) {
	const editor = useEditor();
	const { type, name, look } = effect;

	const apply = () => {
		const targets = getTargetTexts({ editor });
		if (targets.length === 0) {
			insertText({ editor, draft: { ...buildSampleDraft({ editor }), look } });
			return;
		}
		editor.timeline.updateElements({
			updates: targets.map(({ ref, element }) => ({
				...ref,
				patch: { look: applyEffect({ look: element.look, effect: look }) },
			})),
		});
	};

	return (
		<DraggableItem
			name={name}
			preview={
				<LookThumbnail
					service={textPreviewService}
					lookKey={getTextPreviewKey({ kind: "effect", type })}
					stillProgress={1}
					scale={THUMBNAIL_SCALE}
				/>
			}
			dragData={{ id: type, name, type: "text-effect", effectType: type }}
			onAddToTimeline={apply}
			containerClassName="w-full"
		/>
	);
}

function AnimationItem({ animation }: { animation: TextAnimationDefinition }) {
	const editor = useEditor();
	const { side, type, name } = animation;

	const apply = () => {
		const targets = getTargetTexts({ editor });
		const built = buildTextAnimation({ side, type });
		if (targets.length === 0) {
			insertText({
				editor,
				draft: {
					...buildSampleDraft({ editor }),
					[TEXT_ANIMATION_FIELDS[side]]: built,
				},
			});
			toast.info("Added a new text with that animation. Press play to see it.");
			return;
		}
		editor.timeline.setTextAnimation({
			texts: targets.map(({ ref }) => ref),
			side,
			animation: built,
		});
	};

	return (
		<DraggableItem
			name={name}
			preview={
				<LookThumbnail
					service={textPreviewService}
					lookKey={getTextPreviewKey({ kind: side, type })}
					stillProgress={STILL_PROGRESS[side]}
					activeShare={side === "loop" ? 1 : undefined}
					scale={THUMBNAIL_SCALE}
				/>
			}
			dragData={{
				id: `${side}:${type}`,
				name,
				type: "text-animation",
				side,
				animationType: type,
			}}
			onAddToTimeline={apply}
			containerClassName="w-full"
		/>
	);
}
