import {
	circle,
	type Ctx,
	easeInOut,
	easeOut,
	paint,
	part,
	place,
	polygon,
	strokePart,
	TAU,
	wave,
} from "../draw";
import type { MotionSticker } from "../types";

const ARROW = [-38, -11, 4, -11, 4, -28, 40, 0, 4, 28, 4, 11, -38, 11];
const RED = "#ff3b30";
const YELLOW = "#ffd60a";

/** Something drawn by hand: it appears as it's drawn, stays and fades. */
const drawn = ({
	draw,
	...about
}: Pick<MotionSticker, "key" | "name" | "tags" | "ratio"> & {
	draw: (ctx: Ctx, t: number) => void;
}): MotionSticker => ({
	...about,
	group: "arrows",
	seconds: 2.4,
	still: 0.7,
	draw: (ctx, t) =>
		place(ctx, { alpha: 1 - part(t, 0.9, 1) }, () => draw(ctx, t)),
});

function arrowHead(
	ctx: Ctx,
	{
		x,
		y,
		turn,
		color,
		shown,
	}: { x: number; y: number; turn: number; color: string; shown: number },
): void {
	place(ctx, { x, y, turn, scale: shown }, () => {
		ctx.beginPath();
		ctx.moveTo(-18, -15);
		ctx.lineTo(0, 0);
		ctx.lineTo(-18, 15);
		strokePart(ctx, { length: 50, shown: 1, color, width: 8 });
	});
}

export const arrowStickers: MotionSticker[] = [
	{
		key: "arrow-nudge",
		name: "Pointing arrow",
		group: "arrows",
		tags: "arrow point right seta apontar direita",
		seconds: 0.8,
		draw: (ctx, t) => {
			place(ctx, { x: 4 * wave(t), scale: 0.96 }, () => {
				polygon(ctx, ARROW);
				paint(ctx, { fill: RED, line: "#ffffff", width: 4 });
			});
		},
	},
	{
		key: "arrow-yellow",
		name: "Jumping arrow",
		group: "arrows",
		tags: "arrow down jump seta baixo pulando",
		seconds: 0.9,
		draw: (ctx, t) => {
			const jump = Math.sin(t * Math.PI);
			place(
				ctx,
				{ y: 5 - jump * 11, turn: 0.25, scale: 0.86 + 0.06 * jump },
				() => {
					polygon(ctx, ARROW);
					paint(ctx, { fill: YELLOW, width: 4 });
				},
			);
		},
	},
	{
		key: "arrow-3d",
		name: "Spinning arrow",
		group: "arrows",
		tags: "arrow down spin 3d seta baixo girando",
		seconds: 1.8,
		still: 0.08,
		draw: (ctx, t) => {
			const face = Math.cos(t * TAU);
			const depth = Math.sin(t * TAU) * 12 * Math.sign(face || 1);
			place(ctx, { y: 3 * wave(t, 2) }, () => {
				for (let i = 8; i >= 0; i--) {
					// Turned to point down, and squeezed as it spins.
					place(ctx, { x: (i / 8 - 0.5) * depth, scaleX: face }, () => {
						place(ctx, { turn: 0.25 }, () => polygon(ctx, ARROW));
						ctx.fillStyle = i === 0 ? "#4ade80" : "#15803d";
						ctx.fill();
					});
				}
			});
		},
	},
	{
		key: "chevrons",
		name: "Running chevrons",
		group: "arrows",
		tags: "chevrons arrows right neon setas direita correndo",
		seconds: 1,
		ratio: 1.8,
		draw: (ctx, t) => {
			for (let i = 0; i < 4; i++) {
				const lit = 0.5 + 0.5 * Math.cos((t - i / 4) * TAU);
				place(ctx, { x: -52 + i * 34, alpha: 0.25 + 0.75 * lit }, () => {
					ctx.beginPath();
					ctx.moveTo(-11, -27);
					ctx.lineTo(13, 0);
					ctx.lineTo(-11, 27);
					paint(ctx, { line: "#2dd4bf", width: 5 });
				});
			}
		},
	},
	drawn({
		key: "arrow-curved",
		name: "Curved arrow",
		tags: "arrow curved drawn seta curva desenhada",
		draw: (ctx, t) => {
			ctx.beginPath();
			ctx.moveTo(-36, 28);
			ctx.bezierCurveTo(-34, -24, 8, -38, 30, 10);
			strokePart(ctx, {
				length: 112,
				shown: easeInOut(part(t, 0.02, 0.35)),
				color: "#ffffff",
				width: 8,
			});
			arrowHead(ctx, {
				x: 31,
				y: 13,
				turn: 0.18,
				color: "#ffffff",
				shown: easeOut(part(t, 0.3, 0.4)),
			});
		},
	}),
	drawn({
		key: "arrow-loop",
		name: "Loop arrow",
		tags: "arrow loop drawn seta volta desenhada",
		ratio: 1.5,
		draw: (ctx, t) => {
			ctx.beginPath();
			ctx.moveTo(-64, 24);
			ctx.bezierCurveTo(-24, 34, 24, 8, 8, -20);
			ctx.bezierCurveTo(-6, -42, -34, -10, -4, 10);
			ctx.bezierCurveTo(16, 22, 40, 18, 60, 8);
			strokePart(ctx, {
				length: 235,
				shown: easeInOut(part(t, 0.02, 0.45)),
				color: RED,
				width: 8,
			});
			arrowHead(ctx, {
				x: 62,
				y: 7,
				turn: -0.07,
				color: RED,
				shown: easeOut(part(t, 0.36, 0.46)),
			});
		},
	}),
	drawn({
		key: "circle-drawn",
		name: "Hand-drawn circle",
		tags: "circle highlight drawn circulo destaque volta",
		ratio: 1.5,
		draw: (ctx, t) => {
			ctx.beginPath();
			for (let i = 0; i <= 90; i++) {
				const turn = i / 90;
				const angle = -2 + turn * TAU * 1.9;
				const r = 1 + 0.06 * Math.sin(turn * 9) - turn * 0.05;
				ctx.lineTo(Math.cos(angle) * 64 * r, Math.sin(angle) * 40 * r);
			}
			strokePart(ctx, {
				length: 640,
				shown: easeInOut(part(t, 0.02, 0.5)),
				color: RED,
				width: 5,
			});
		},
	}),
	drawn({
		key: "underline",
		name: "Underline",
		tags: "underline highlight drawn sublinhado destaque risco",
		ratio: 2.6,
		draw: (ctx, t) => {
			ctx.beginPath();
			ctx.moveTo(-118, 0);
			ctx.quadraticCurveTo(0, -18, 116, -8);
			ctx.quadraticCurveTo(0, -4, -70, 20);
			strokePart(ctx, {
				length: 430,
				shown: easeInOut(part(t, 0.02, 0.4)),
				color: YELLOW,
				width: 11,
			});
		},
	}),
	drawn({
		key: "cross",
		name: "Wrong",
		tags: "wrong cross x no errado nao xis",
		draw: (ctx, t) => {
			const stroke = (side: number, shown: number) => {
				ctx.beginPath();
				ctx.moveTo(-30 * side, -30);
				ctx.lineTo(30 * side, 30);
				strokePart(ctx, { length: 86, shown, color: RED, width: 15, rim: 4 });
			};
			stroke(1, easeOut(part(t, 0.02, 0.16)));
			stroke(-1, easeOut(part(t, 0.18, 0.32)));
		},
	}),
	drawn({
		key: "check",
		name: "Right",
		tags: "right check yes ok certo correto sim",
		draw: (ctx, t) => {
			ctx.beginPath();
			ctx.moveTo(-33, 3);
			ctx.lineTo(-10, 26);
			ctx.lineTo(34, -26);
			strokePart(ctx, {
				length: 102,
				shown: easeOut(part(t, 0.02, 0.3)),
				color: "#34c759",
				width: 15,
				rim: 4,
			});
		},
	}),
	{
		key: "focus",
		name: "Focus frame",
		group: "arrows",
		tags: "focus frame target highlight foco mira quadro destaque",
		seconds: 1.6,
		draw: (ctx, t) => {
			const r = 40 + 4 * wave(t);
			for (const x of [-1, 1]) {
				for (const y of [-1, 1]) {
					ctx.beginPath();
					ctx.moveTo(x * r, y * (r - 18));
					ctx.lineTo(x * r, y * r);
					ctx.lineTo(x * (r - 18), y * r);
					paint(ctx, { line: YELLOW, width: 3 });
				}
			}
		},
	},
	{
		key: "tap",
		name: "Tap here",
		group: "arrows",
		tags: "tap click touch finger here toque clique dedo aqui",
		seconds: 1.5,
		still: 0.5,
		draw: (ctx, t) => {
			const down = Math.sin(part(t, 0.1, 0.5) * Math.PI);
			for (const late of [0, 0.15]) {
				const grow = part(t, 0.28 + late, 0.8 + late);
				circle(ctx, -6, -18, 6 + grow * 24);
				ctx.save();
				ctx.globalAlpha *= grow === 0 ? 0 : 1 - grow;
				paint(ctx, { line: "#38bdf8", width: 2.2 });
				ctx.restore();
			}
			place(
				ctx,
				{ x: -7, y: -18 + (1 - down) * 7, scale: 1 - 0.07 * down },
				() => {
					ctx.beginPath();
					ctx.moveTo(-5, 4);
					ctx.arcTo(-5, -4, 0, -4, 5);
					ctx.arcTo(6, -4, 6, 4, 5);
					ctx.lineTo(6, 20);
					ctx.lineTo(24, 24);
					ctx.quadraticCurveTo(31, 26, 30, 33);
					ctx.lineTo(27, 48);
					ctx.quadraticCurveTo(25, 56, 17, 56);
					ctx.lineTo(4, 56);
					ctx.quadraticCurveTo(-1, 56, -5, 50);
					ctx.lineTo(-18, 35);
					ctx.quadraticCurveTo(-20, 28, -13, 28);
					ctx.lineTo(-5, 33);
					ctx.closePath();
					paint(ctx, { fill: "#ffffff", width: 1.8 });
				},
			);
		},
	},
];
