"use client";

import { useState } from "react";
import { toast } from "sonner";
import { isAbort } from "@/ai/client";
import { AiSetupNotice } from "@/ai/components/setup-notice";
import { useAiConnection } from "@/ai/store";
import { TRANSLATION_LANGUAGES, translateLines } from "@/ai/translate";
import { SectionField } from "@/components/section";
import { Button } from "@/components/ui/button";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import type { EditorCore } from "@/core";
import { useEditor } from "@/editor/use-editor";
import { rewrapCaption } from "@/subtitles/build-subtitle-text-element";
import { getTextTracks } from "@/text-styles/targets";

/** Generated and imported captions; other texts are left alone. */
function getCaptions({ editor }: { editor: EditorCore }) {
	return getTextTracks({ tracks: editor.scenes.getActiveScene().tracks })
		.flatMap((track) =>
			track.elements.map((element) => ({ trackId: track.id, element })),
		)
		.filter(
			({ element }) =>
				/^Caption \d+$/.test(element.name) &&
				String(element.params.content ?? "").trim() !== "",
		)
		.sort((a, b) => a.element.startTime - b.element.startTime);
}

export function TranslateCaptions() {
	const editor = useEditor();
	const count = useEditor((current) => getCaptions({ editor: current }).length);
	const connection = useAiConnection({ task: "text" });
	const [language, setLanguage] = useState("English");
	const [request, setRequest] = useState<AbortController | null>(null);

	const translate = async () => {
		if (!connection) return;
		const captions = getCaptions({ editor });
		const controller = new AbortController();
		setRequest(controller);
		try {
			const lines = await translateLines({
				connection,
				language,
				signal: controller.signal,
				lines: captions.map(({ element }) =>
					String(element.params.content).replace(/\s+/g, " ").trim(),
				),
			});
			const current = new Map(
				getCaptions({ editor }).map((caption) => [caption.element.id, caption]),
			);
			const { canvasSize } = editor.project.getActive().settings;
			// Skip any that were deleted or rewritten in the meantime.
			const updates = captions.flatMap(({ element }, index) => {
				const now = current.get(element.id);
				if (!now || now.element.params.content !== element.params.content)
					return [];
				const content = rewrapCaption({
					text: lines[index],
					element: now.element,
					canvasSize,
				});
				return [
					{
						trackId: now.trackId,
						elementId: element.id,
						patch: { params: { ...now.element.params, content } },
					},
				];
			});
			editor.timeline.updateElements({ updates });
			toast.success(
				`Translated ${updates.length} ${updates.length === 1 ? "caption" : "captions"}`,
			);
		} catch (error) {
			if (isAbort(error)) return;
			console.error("Translation failed:", error);
			toast.error("The translation didn't work", {
				description: error instanceof Error ? error.message : undefined,
				duration: 10_000,
			});
		} finally {
			setRequest(null);
		}
	};

	return (
		<SectionField label="Translate captions">
			{connection ? (
				<div className="flex flex-col gap-2">
					<Select value={language} onValueChange={setLanguage}>
						<SelectTrigger aria-label="Translate to">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							{TRANSLATION_LANGUAGES.map((name) => (
								<SelectItem key={name} value={name}>
									{name}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
					<Button
						variant="secondary"
						disabled={count === 0 || request !== null}
						onClick={() => void translate()}
					>
						{request && <Spinner className="mr-1" />}
						{request
							? "Translating..."
							: count === 0
								? "No captions yet"
								: `Translate ${count} ${count === 1 ? "caption" : "captions"}`}
					</Button>
					{request && (
						<Button variant="outline" onClick={() => request.abort()}>
							Cancel
						</Button>
					)}
					<p className="text-muted-foreground text-xs">
						Runs on {connection.name}. The caption text is sent there.
					</p>
				</div>
			) : (
				<AiSetupNotice text="Needs an AI service: add one under Text." />
			)}
		</SectionField>
	);
}
