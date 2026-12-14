"use client";

import { useEffect, useRef } from "react";
import { loadAnimatedSticker } from "@/stickers/animated";

const SIZE = 144;

/** Plays a sticker for as long as it's on screen. Nothing shows until it's loaded. */
export function StickerMotion({
	stickerId,
	onStart,
}: {
	stickerId: string;
	onStart: () => void;
}) {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const onStartRef = useRef(onStart);
	onStartRef.current = onStart;

	useEffect(() => {
		let request = 0;
		let isGone = false;

		const play = async () => {
			const sticker = await loadAnimatedSticker(stickerId);
			const canvas = canvasRef.current;
			const ctx = canvas?.getContext("2d");
			if (isGone || !canvas || !ctx) return;
			canvas.width = SIZE * Math.min(1, sticker.ratio);
			canvas.height = SIZE / Math.max(1, sticker.ratio);
			const start = performance.now();
			const drawNext = (now: number) => {
				const seconds = Math.max(0, now - start) / 1000;
				ctx.clearRect(0, 0, canvas.width, canvas.height);
				sticker.draw({
					ctx,
					width: canvas.width,
					height: canvas.height,
					time: seconds % sticker.seconds,
				});
				request = requestAnimationFrame(drawNext);
			};
			drawNext(start);
			onStartRef.current();
		};

		play().catch((error) => {
			// The still picture stays.
			console.warn("The sticker can't be played:", error);
		});
		return () => {
			isGone = true;
			cancelAnimationFrame(request);
		};
	}, [stickerId]);

	return (
		<canvas
			ref={canvasRef}
			width={0}
			height={0}
			className="pointer-events-none size-full object-contain"
		/>
	);
}
