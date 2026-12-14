import {
	chance,
	circle,
	COMIC_FONT,
	type Ctx,
	easeOut,
	INK,
	paint,
	part,
	place,
	polygon,
	popInOut,
	star,
	TAU,
	vertical,
	wave,
	write,
} from "../draw";
import type { MotionSticker } from "../types";

/** A word on an explosion that lands hard and keeps shaking a little. */
function bang({
	key,
	name,
	text,
	tags,
	colors,
	ink,
}: {
	key: string;
	name: string;
	text: string;
	tags: string;
	/** Of the outer and the inner explosion. */
	colors: [string, string];
	ink: [string, string];
}): MotionSticker {
	const burst = (ctx: Ctx, r: number, points: number) =>
		place(ctx, { scaleX: 1.35, scaleY: 1 }, () =>
			star(ctx, { r, points, inner: 0.72, uneven: 0.13 }),
		);
	return {
		key,
		name,
		group: "comic",
		tags,
		seconds: 2,
		ratio: 1.35,
		still: 0.5,
		fonts: [COMIC_FONT],
		draw: (ctx, t) => {
			const step = Math.floor(t * 16);
			const shake = (1 - part(t, 0.1, 0.5)) * 4.8 + 1;
			const x = (chance(step) - 0.5) * shake;
			const y = (chance(step + 40) - 0.5) * shake;
			place(ctx, { x, y, scale: popInOut(t, 0.14, 0.9) }, () => {
				burst(ctx, 46, 13);
				paint(ctx, { fill: colors[0], width: 2 });
				burst(ctx, 36, 11);
				paint(ctx, { fill: colors[1] });
				place(ctx, { turn: -0.025, scale: 1 + 0.05 * wave(t, 3) }, () =>
					write(ctx, text, {
						size: 44,
						font: COMIC_FONT,
						fill: vertical(ctx, -18, 18, ...ink),
						width: 3,
						maxWidth: 90,
					}),
				);
			});
		},
	};
}

/** Round puffs joined into one shape. Three numbers each: x, y, radius. */
function cloud(ctx: Ctx, puffs: readonly number[]): void {
	const trace = (grow: number) => {
		ctx.beginPath();
		for (let i = 0; i < puffs.length; i += 3) {
			ctx.moveTo(puffs[i] + puffs[i + 2] + grow, puffs[i + 1]);
			ctx.arc(puffs[i], puffs[i + 1], puffs[i + 2] + grow, 0, TAU);
		}
	};
	trace(3);
	paint(ctx, { fill: INK });
	trace(0);
	paint(ctx, { fill: "#ffffff" });
}

const THOUGHT = [
	[-34, 0, 15],
	[-20, -14, 17],
	[4, -19, 18],
	[26, -10, 17],
	[35, 5, 14],
	[14, 13, 17],
	[-14, 13, 16],
	[0, 0, 22],
].flat();

const BOLT = [4, -44, -26, 6, -4, 6, -12, 44, 26, -10, 4, -10, 20, -44];

export const comicStickers: MotionSticker[] = [
	bang({
		key: "pow",
		name: "Pow!",
		text: "POW!",
		tags: "pow punch comic explosion soco quadrinho explosao",
		colors: ["#ef4444", "#facc15"],
		ink: ["#ffffff", "#fde68a"],
	}),
	bang({
		key: "boom",
		name: "Boom!",
		text: "BOOM!",
		tags: "boom comic explosion bomba quadrinho explosao",
		colors: ["#f97316", "#312e81"],
		ink: ["#fef08a", "#fb923c"],
	}),
	bang({
		key: "wow",
		name: "Wow!",
		text: "WOW!",
		tags: "wow amazing comic uau incrivel quadrinho",
		colors: ["#2563eb", "#7dd3fc"],
		ink: ["#ffffff", "#f9a8d4"],
	}),
	bang({
		key: "omg",
		name: "OMG!",
		text: "OMG!",
		tags: "omg shock comic meu deus choque quadrinho",
		colors: ["#db2777", "#fbcfe8"],
		ink: ["#ffffff", "#f472b6"],
	}),
	bang({
		key: "lol",
		name: "LOL",
		text: "LOL",
		tags: "lol laugh funny comic risada engracado",
		colors: ["#16a34a", "#d9f99d"],
		ink: ["#ffffff", "#86efac"],
	}),
	bang({
		key: "kkkk",
		name: "KKKK",
		text: "KKKK",
		tags: "laugh kkk risada rindo engracado",
		colors: ["#7c3aed", "#fde047"],
		ink: ["#ffffff", "#ddd6fe"],
	}),
	bang({
		key: "eita",
		name: "Eita!",
		text: "EITA!",
		tags: "oops wow eita opa susto",
		colors: ["#0d9488", "#fef9c3"],
		ink: ["#ffffff", "#5eead4"],
	}),
	bang({
		key: "fail",
		name: "Fail",
		text: "FAIL",
		tags: "fail wrong lose falhou errou perdeu",
		colors: ["#44403c", "#ef4444"],
		ink: ["#ffffff", "#d6d3d1"],
	}),
	{
		key: "question",
		name: "Question marks",
		group: "comic",
		tags: "question confused what interrogacao duvida confuso",
		seconds: 2,
		ratio: 1.3,
		fonts: [COMIC_FONT],
		draw: (ctx, t) => {
			["#38bdf8", "#facc15", "#f472b6"].forEach((fill, i) => {
				const isMiddle = i === 1;
				place(
					ctx,
					{
						x: (i - 1) * 38,
						y: (isMiddle ? 1 : 12) - 6 * Math.abs(wave(t, 1, i / 6)),
						turn: (i - 1) * 0.04 + 0.025 * wave(t, 2, i / 3),
					},
					() =>
						write(ctx, "?", {
							size: isMiddle ? 88 : 64,
							font: COMIC_FONT,
							fill,
							width: 3.4,
						}),
				);
			});
		},
	},
	{
		key: "exclamation",
		name: "Exclamation",
		group: "comic",
		tags: "exclamation alert warning surprise exclamacao alerta surpresa",
		seconds: 1.4,
		still: 0.5,
		fonts: [COMIC_FONT],
		draw: (ctx, t) => {
			for (const side of [-1, 1]) {
				place(
					ctx,
					{
						x: side * 17,
						turn: side * 0.03,
						scale: popInOut(t, side < 0 ? 0.2 : 0.3, 0.88),
					},
					() =>
						write(ctx, "!", {
							size: 100,
							font: COMIC_FONT,
							fill: "#ff3b30",
							line: "#ffffff",
							width: 4,
						}),
				);
			}
		},
	},
	{
		key: "anger",
		name: "Anger",
		group: "comic",
		tags: "anger mad anime vein raiva bravo irritado",
		seconds: 0.8,
		draw: (ctx, t) => {
			place(ctx, { scale: 1 + 0.09 * wave(t), turn: 0.02 * wave(t, 2) }, () => {
				for (let i = 0; i < 4; i++) {
					place(ctx, { turn: i / 4 }, () => {
						ctx.beginPath();
						ctx.moveTo(9, -38);
						ctx.quadraticCurveTo(9, -9, 38, -9);
						paint(ctx, { line: "#ef4444", width: 5 });
					});
				}
			});
		},
	},
	{
		key: "sweat",
		name: "Sweat drops",
		group: "comic",
		tags: "sweat nervous anime drops suor nervoso gotas",
		seconds: 1.2,
		draw: (ctx, t) => {
			for (let i = 0; i < 6; i++) {
				const go = (t + i / 6) % 1;
				const angle = -0.8 + (i % 3) * 0.8;
				const reach = 10 + go * 58;
				place(
					ctx,
					{
						x: Math.sin(angle) * reach,
						y: 36 - Math.cos(angle) * reach,
						turn: angle / TAU,
						alpha: Math.sin(go * Math.PI) * 1.6,
					},
					() => {
						ctx.beginPath();
						ctx.moveTo(0, -13);
						ctx.quadraticCurveTo(7.5, -2, 7.5, 1.5);
						ctx.arc(0, 1.5, 7.5, 0, Math.PI);
						ctx.quadraticCurveTo(-7.5, -2, 0, -13);
						ctx.closePath();
						paint(ctx, { fill: "#7dd3fc", line: "#0369a1", width: 1.6 });
					},
				);
			}
		},
	},
	{
		key: "zzz",
		name: "Zzz",
		group: "comic",
		tags: "sleep zzz tired bored dormir sono cansado tedio",
		seconds: 2.4,
		fonts: [COMIC_FONT],
		draw: (ctx, t) => {
			for (let i = 0; i < 3; i++) {
				const go = (t + i / 3) % 1;
				place(
					ctx,
					{
						x: -24 + go * 46,
						y: 34 - go * 62,
						scale: 0.5 + go * 0.7,
						turn: 0.03 * wave(go),
						alpha: Math.min(1, go * 6, (1 - go) * 5),
					},
					() =>
						write(ctx, "Z", {
							size: 38,
							font: COMIC_FONT,
							fill: "#a5b4fc",
							line: "#312e81",
							width: 2.6,
						}),
				);
			}
		},
	},
	{
		key: "thinking",
		name: "Thought cloud",
		group: "comic",
		tags: "thinking thought cloud bubble pensando pensamento nuvem balao",
		seconds: 2.4,
		ratio: 1.25,
		draw: (ctx, t) => {
			place(ctx, { y: -8 + 1.5 * wave(t) }, () => {
				cloud(ctx, THOUGHT);
				for (let i = 0; i < 3; i++) {
					const up = Math.max(0, wave(t, 2, -i * 0.14));
					circle(ctx, (i - 1) * 19, -1 - up * 5, 5);
					paint(ctx, { fill: INK });
				}
			});
			cloud(ctx, [-29, 30, 6]);
			cloud(ctx, [-41, 41, 3.4]);
		},
	},
	{
		key: "lightning",
		name: "Lightning",
		group: "comic",
		tags: "lightning bolt energy power raio energia poder",
		seconds: 1.2,
		still: 0.5,
		draw: (ctx, t) => {
			const isLit = t < 0.12 || (t > 0.2 && t < 0.3);
			place(
				ctx,
				{ scale: isLit ? 1.02 : 0.95, turn: 0.01 * wave(t, 4) },
				() => {
					polygon(ctx, BOLT);
					paint(ctx, { fill: isLit ? "#fef9c3" : "#facc15", width: 3 });
				},
			);
		},
	},
	{
		key: "speed-lines",
		name: "Focus lines",
		group: "comic",
		tags: "speed focus lines manga anime linhas velocidade impacto",
		seconds: 0.6,
		ratio: 16 / 9,
		draw: (ctx, t) => {
			const step = Math.floor(t * 6);
			ctx.fillStyle = "#ffffff";
			for (let i = 0; i < 70; i++) {
				const seed = i + step * 100;
				const angle = ((i + chance(seed)) / 70) * TAU;
				const inner = 0.62 + 0.3 * chance(seed + 7);
				const half = 0.004 + 0.016 * chance(seed + 13);
				ctx.beginPath();
				ctx.moveTo(Math.cos(angle) * inner * 88, Math.sin(angle) * inner * 50);
				ctx.lineTo(Math.cos(angle - half) * 140, Math.sin(angle - half) * 110);
				ctx.lineTo(Math.cos(angle + half) * 140, Math.sin(angle + half) * 110);
				ctx.fill();
			}
		},
	},
	{
		key: "impact",
		name: "Impact",
		group: "comic",
		tags: "impact hit burst lines impacto batida pancada",
		seconds: 0.9,
		still: 0.22,
		draw: (ctx, t) => {
			const tail = easeOut(part(t, 0.1, 0.65));
			const tip = easeOut(part(t, 0, 0.4));
			if (tail >= 1) return;
			for (let i = 0; i < 12; i++) {
				const angle = (i / 12) * TAU;
				const reach = i % 2 ? 23 : 31;
				const from = 14 + tail * reach;
				const to = 14 + tip * reach;
				ctx.beginPath();
				ctx.moveTo(Math.cos(angle) * from, Math.sin(angle) * from);
				ctx.lineTo(Math.cos(angle) * to, Math.sin(angle) * to);
				paint(ctx, { line: "#ffffff", width: 2.4 * (1 - tail) + 0.4 });
			}
		},
	},
];
