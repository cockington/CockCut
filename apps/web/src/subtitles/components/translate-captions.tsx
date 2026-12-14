"use client";

import { useState } from "react";
import { toast } from "sonner";
import { isAbort } from "@/ai/client";
import { AiSetupNotice } from "@/ai/components/setup-notice";
import { useAiConnection } from "@/ai/store";
import { TRANSLATION_LANGUAGES } from "@/ai/translate";
import { SectionField } from "@/components/section";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { useEditor } from "@/editor/use-editor";
import { translateCaptions } from "../edit";
import { useCaptionTrack } from "./use-caption-track";

export function TranslateCaptions() {
	const editor = useEditor();
	const { track } = useCaptionTrack();
	const connection = useAiConnection({ task: "text" });
	const [language, setLanguage] = useState("English");
	const [keepsOriginal, setKeepsOriginal] = useState(false);
	const [request, setRequest] = useState<AbortController | null>(null);
	const count = track?.captions.length ?? 0;

	const translate = async () => {
		if (!connection || !track) return;
		const controller = new AbortController();
		setRequest(controller);
		try {
			const done = await translateCaptions({
				editor,
				connection,
				trackId: track.id,
				language,
				keepsOriginal,
				signal: controller.signal,
			});
			toast.success(
				`Translated ${done} ${done === 1 ? "caption" : "captions"}`,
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
					<div className="flex items-center justify-between">
						<Label htmlFor="keep-original" className="text-xs">
							Show both languages
						</Label>
						<Switch
							id="keep-original"
							checked={keepsOriginal}
							onCheckedChange={setKeepsOriginal}
						/>
					</div>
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
