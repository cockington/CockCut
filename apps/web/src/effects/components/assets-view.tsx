"use client";

import { DraggableItem } from "@/components/editor/panels/assets/draggable-item";
import { useEditor } from "@/editor/use-editor";
import {
	EFFECT_CATEGORIES,
	EFFECT_TARGET_ELEMENT_TYPES,
	searchEffects,
} from "@/effects";
import { PREVIEW_SECONDS } from "@/effects/looks/define";
import {
	effectLookPreviewService,
	getStillProgress,
} from "@/effects/looks/preview";
import type { EffectDefinition } from "@/effects/types";
import { buildEffectElement } from "@/timeline/element-utils";
import {
	LookGallery,
	LookThumbnail,
} from "@/transitions/components/look-gallery";

/** Twice the size it is shown at, so that fine textures can be seen. */
const PREVIEW_SCALE = 2;

export function EffectsView() {
	return (
		<LookGallery
			noun="effects"
			categories={EFFECT_CATEGORIES}
			search={searchEffects}
			minItemWidth={84}
			renderLook={(effect) => <EffectItem key={effect.type} effect={effect} />}
		/>
	);
}

function EffectItem({
	effect: { type, name, stillSeconds },
}: {
	effect: EffectDefinition;
}) {
	const editor = useEditor();

	const addLayer = () =>
		editor.timeline.insertElement({
			placement: { mode: "auto", trackType: "effect" },
			element: buildEffectElement({
				effectType: type,
				startTime: editor.playback.getCurrentTime(),
			}),
		});

	return (
		<DraggableItem
			name={name}
			preview={
				<LookThumbnail
					service={effectLookPreviewService}
					lookKey={type}
					stillProgress={getStillProgress({ stillSeconds })}
					loopMs={PREVIEW_SECONDS * 1000}
					activeShare={1}
					scale={PREVIEW_SCALE}
				/>
			}
			dragData={{
				id: type,
				name,
				type: "effect",
				effectType: type,
				targetElementTypes: EFFECT_TARGET_ELEMENT_TYPES,
			}}
			onAddToTimeline={addLayer}
			aspectRatio={16 / 9}
			isRounded
			variant="card"
			containerClassName="w-full"
		/>
	);
}
