"use client";

import { useState } from "react";
import { PanelView } from "@/components/editor/panels/assets/views/base-panel";
import { useAssetsPanelStore } from "@/components/editor/panels/assets/assets-panel-store";
import {
	Section,
	SectionContent,
	SectionHeader,
	SectionTitle,
} from "@/components/section";
import { Button } from "@/components/ui/button";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { useEditor } from "@/editor/use-editor";
import type { AiConnection } from "../client";
import { editPhoto, makePicture, PHOTO_TOOLS } from "../images";
import { getPhotoTarget, runPhotoJob, usePhotoJobStore } from "../photo-job";
import { useAiConnection } from "../store";
import { AiSetupNotice } from "./setup-notice";

const SHAPES = [
	{ id: "project", name: "Same as the video", width: 0, height: 0 },
	{ id: "wide", name: "Wide (16:9)", width: 16, height: 9 },
	{ id: "tall", name: "Tall (9:16)", width: 9, height: 16 },
	{ id: "square", name: "Square", width: 1, height: 1 },
];

export function AiView() {
	const connection = useAiConnection({ task: "image" });
	const openAiSettings = useAssetsPanelStore((state) => state.openAiSettings);

	return (
		<PanelView
			title="AI"
			contentClassName="px-0"
			actions={
				<Button variant="outline" size="sm" onClick={openAiSettings}>
					AI settings
				</Button>
			}
		>
			{connection ? (
				<PictureTools connection={connection} />
			) : (
				<div className="p-4 pt-1">
					<AiSetupNotice text="Color old photos, remove backgrounds, restore blurry shots and make new pictures. These need an AI service: add one under Pictures." />
				</div>
			)}
		</PanelView>
	);
}

function PictureTools({ connection }: { connection: AiConnection }) {
	const job = usePhotoJobStore((state) => state.job);

	return (
		<div className="flex flex-col">
			{job && (
				<div className="flex items-center gap-2 p-4 pt-1" role="status">
					<Spinner />
					<span className="flex-1 truncate text-sm">
						{job.label}… this can take a minute
					</span>
					<Button
						variant="outline"
						size="sm"
						onClick={() => job.controller.abort()}
					>
						Cancel
					</Button>
				</div>
			)}
			<EditPhoto connection={connection} isBusy={job !== null} />
			<MakePicture connection={connection} isBusy={job !== null} />
			<p className="text-muted-foreground p-4 text-xs">
				Runs on {connection.name} with {connection.model}. The photo or your
				description is sent there.
			</p>
		</div>
	);
}

function EditPhoto({
	connection,
	isBusy,
}: {
	connection: AiConnection;
	isBusy: boolean;
}) {
	const editor = useEditor();
	// An array, because useEditor compares those item by item.
	const [element, asset] = useEditor((current) => {
		const target = getPhotoTarget({ editor: current });
		return [target?.element, target?.asset] as const;
	});
	const [prompt, setPrompt] = useState("");

	const run = ({
		label,
		prompt,
		isCutout,
	}: {
		label: string;
		prompt: string;
		isCutout?: boolean;
	}) => {
		const target = getPhotoTarget({ editor });
		if (!target) return;
		const { asset } = target;
		void runPhotoJob({
			editor,
			label,
			name: `${asset.name.replace(/\.[^.]+$/, "")} (${label.toLowerCase()})`,
			target,
			make: ({ signal }) =>
				editPhoto({ connection, file: asset.file, prompt, isCutout, signal }),
		});
	};

	return (
		<Section showTopBorder={false}>
			<SectionHeader>
				<SectionTitle className="flex-1">Change a photo</SectionTitle>
			</SectionHeader>
			<SectionContent className="flex flex-col gap-3">
				{element && asset ? (
					<div className="flex items-center gap-2">
						{asset.thumbnailUrl && (
							// eslint-disable-next-line @next/next/no-img-element -- a local data URL
							<img
								src={asset.thumbnailUrl}
								alt=""
								className="size-10 rounded-sm border object-cover"
							/>
						)}
						<span className="truncate text-sm">{element.name}</span>
					</div>
				) : (
					<p className="text-muted-foreground text-xs">
						Select a photo on the timeline. Videos don&apos;t work here.
					</p>
				)}
				{PHOTO_TOOLS.map((tool) => (
					<div key={tool.id} className="flex flex-col gap-1">
						<Button
							variant="secondary"
							className="w-full"
							disabled={!element || isBusy}
							onClick={() =>
								run({
									label: tool.name,
									prompt: tool.prompt,
									isCutout: tool.isCutout,
								})
							}
						>
							{tool.name}
						</Button>
						<p className="text-muted-foreground px-0.5 text-xs">{tool.text}</p>
					</div>
				))}
				<Textarea
					value={prompt}
					onChange={(event) => setPrompt(event.target.value)}
					placeholder="Or say what to change, like: make the sky stormy"
					aria-label="What to change"
				/>
				<Button
					disabled={!element || isBusy || !prompt.trim()}
					onClick={() => run({ label: "Edited", prompt: prompt.trim() })}
				>
					Change photo
				</Button>
			</SectionContent>
		</Section>
	);
}

function MakePicture({
	connection,
	isBusy,
}: {
	connection: AiConnection;
	isBusy: boolean;
}) {
	const editor = useEditor();
	const canvasSize = useEditor(
		(current) => current.project.getActive().settings.canvasSize,
	);
	const [prompt, setPrompt] = useState("");
	const [shapeId, setShapeId] = useState(SHAPES[0].id);

	const run = () => {
		const description = prompt.trim();
		const shape = SHAPES.find(({ id }) => id === shapeId);
		const { width, height } =
			!shape || shape.id === "project" ? canvasSize : shape;
		void runPhotoJob({
			editor,
			label: "Making a picture",
			name: description.slice(0, 40).replace(/[\\/:*?"<>|\n]/g, " "),
			target: null,
			make: ({ signal }) =>
				makePicture({ connection, prompt: description, width, height, signal }),
		});
	};

	return (
		<Section showTopBorder={false}>
			<SectionHeader>
				<SectionTitle className="flex-1">Make a picture</SectionTitle>
			</SectionHeader>
			<SectionContent className="flex flex-col gap-3">
				<Textarea
					value={prompt}
					onChange={(event) => setPrompt(event.target.value)}
					placeholder="A banana surfing a huge wave at sunset"
					aria-label="Picture description"
				/>
				<Select value={shapeId} onValueChange={setShapeId}>
					<SelectTrigger aria-label="Shape">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						{SHAPES.map(({ id, name }) => (
							<SelectItem key={id} value={id}>
								{name}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
				<Button disabled={isBusy || !prompt.trim()} onClick={run}>
					Make picture
				</Button>
			</SectionContent>
		</Section>
	);
}
