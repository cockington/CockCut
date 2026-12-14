import {
	chance,
	circle,
	type Ctx,
	easeInOut,
	easeOut,
	glint,
	heart,
	INK,
	overshoot,
	paint,
	part,
	place,
	polygon,
	popInOut,
	star,
	strokePart,
	TAU,
	wave,
} from "../draw";
import type { MotionSticker } from "../types";

const PINK = "#ff2d55";
const GOLD = "#ffd24a";
const CONFETTI = ["#ef4444", "#facc15", "#22c55e", "#3b82f6", "#ec4899"];

/** Runs each of `count` things from 0 to 1, one after the other, forever. */
function stream(
	t: number,
	count: number,
	draw: (go: number, i: number) => void,
): void {
	for (let i = 0; i < count; i++) draw((t + i / count) % 1, i);
}

const fadeEnds = (go: number) => Math.min(1, go * 5, (1 - go) * 4);

function note(ctx: Ctx, isDouble: boolean): void {
	ctx.beginPath();
	ctx.ellipse(-4, 9, 6, 4.5, -0.35, 0, TAU);
	ctx.rect(-0.4, -14, 2.6, 23);
	if (isDouble) {
		ctx.moveTo(22, 6);
		ctx.ellipse(16, 6, 6, 4.5, -0.35, 0, TAU);
		ctx.rect(19.6, -17, 2.6, 23);
		ctx.moveTo(-0.4, -14);
		ctx.lineTo(22.2, -17);
		ctx.lineTo(22.2, -10);
		ctx.lineTo(-0.4, -7);
	} else {
		ctx.moveTo(1, -14);
		ctx.quadraticCurveTo(13, -10, 10, 1);
		ctx.quadraticCurveTo(9, -6, 1, -7);
	}
	ctx.closePath();
}

const loveStickers: MotionSticker[] = [
	{
		key: "heart-beat",
		name: "Beating heart",
		group: "love",
		tags: "heart beat love coracao batendo amor",
		seconds: 1,
		draw: (ctx, t) => {
			const beat =
				Math.sin(part(t, 0, 0.25) * Math.PI) +
				0.6 * Math.sin(part(t, 0.28, 0.55) * Math.PI);
			place(ctx, { y: 2, scale: 0.94 + 0.12 * beat }, () => {
				heart(ctx, 38);
				paint(ctx, { fill: PINK, line: "#ffffff", width: 3 });
				ctx.beginPath();
				ctx.arc(-15, -15, 11, 2.9, 4.3);
				paint(ctx, { line: "rgba(255,255,255,0.75)", width: 2.4 });
			});
		},
	},
	{
		key: "hearts-rising",
		name: "Rising hearts",
		group: "love",
		tags: "hearts float love tiktok live coracoes subindo flutuando amor",
		seconds: 3,
		draw: (ctx, t) => {
			const colors = [PINK, "#ff7aa2", "#c026d3", "#fb7185"];
			stream(t, 9, (go, i) => {
				place(
					ctx,
					{
						x: (chance(i) - 0.5) * 56 + 8 * wave(go, 1.5, chance(i + 9)),
						y: 46 - go * 88,
						scale: (0.5 + 0.6 * chance(i + 20)) * Math.min(1, go * 6),
						turn: 0.05 * wave(go, 1, chance(i + 3)),
						alpha: fadeEnds(go),
					},
					() => {
						heart(ctx, 11);
						paint(ctx, { fill: colors[i % colors.length] });
					},
				);
			});
		},
	},
	{
		key: "heart-broken",
		name: "Broken heart",
		group: "love",
		tags: "broken heart sad coracao partido triste",
		seconds: 2.4,
		still: 0.6,
		draw: (ctx, t) => {
			const open = easeOut(part(t, 0.3, 0.45)) * (1 - part(t, 0.85, 1));
			const shiver = t < 0.3 ? wave(t, 12) * 1.2 * part(t, 0.1, 0.3) : 0;
			const crack = [0, -60, 6, -14, -7, -2, 6, 12, -4, 22, 0, 60];
			for (const side of [-1, 1]) {
				place(
					ctx,
					{ x: side * open * 6 + shiver, y: 38, turn: side * open * 0.035 },
					() => {
						ctx.translate(0, -36);
						ctx.beginPath();
						for (let i = 0; i < crack.length; i += 2) {
							ctx.lineTo(crack[i], crack[i + 1]);
						}
						ctx.lineTo(side * 70, 60);
						ctx.lineTo(side * 70, -60);
						ctx.closePath();
						ctx.clip();
						heart(ctx, 36);
						paint(ctx, { fill: "#e11d48" });
					},
				);
			}
		},
	},
	{
		key: "heart-drawn",
		name: "Hand-drawn heart",
		group: "love",
		tags: "heart drawn line love coracao desenhado amor",
		seconds: 2.4,
		still: 0.7,
		draw: (ctx, t) => {
			place(
				ctx,
				{ alpha: 1 - part(t, 0.9, 1), scale: 1 + 0.03 * wave(t, 3) },
				() => {
					heart(ctx, 37);
					strokePart(ctx, {
						length: 250,
						shown: easeInOut(part(t, 0.02, 0.5)),
						color: PINK,
						width: 6,
					});
				},
			);
		},
	},
	{
		key: "love-letter",
		name: "Love letter",
		group: "love",
		tags: "love letter mail message carta amor mensagem envelope",
		seconds: 2.6,
		still: 0.6,
		draw: (ctx, t) => {
			const up =
				overshoot(part(t, 0.15, 0.4)) * (1 - easeOut(part(t, 0.85, 1)));
			place(ctx, { y: 14 }, () => {
				polygon(ctx, [-36, -18, 0, -44, 36, -18, 36, 26, -36, 26]);
				paint(ctx, { fill: "#f9a8d4", width: 2 });
				place(ctx, { y: 4 - up * 34, scale: 0.8 + 0.2 * up }, () => {
					heart(ctx, 18);
					paint(ctx, { fill: PINK, line: "#ffffff", width: 2 });
				});
				polygon(ctx, [-36, -18, 0, 10, 36, -18, 36, 26, -36, 26]);
				paint(ctx, { fill: "#fbcfe8", width: 2 });
			});
		},
	},
];

const partyStickers: MotionSticker[] = [
	{
		key: "confetti-fall",
		name: "Falling confetti",
		group: "party",
		tags: "confetti party celebrate confete festa parabens caindo",
		seconds: 3,
		ratio: 16 / 9,
		draw: (ctx, t) => {
			stream(t, 70, (go, i) => {
				// Out of step with the order, or they would fall in a diagonal.
				const fall = (go + chance(i + 60)) % 1;
				place(
					ctx,
					{
						x: (chance(i) - 0.5) * 178 + 5 * wave(fall, 2, chance(i + 5)),
						y: -56 + fall * 112,
						turn: chance(i + 8) + fall * Math.round(1 + 2 * chance(i + 11)),
						scaleY: Math.cos((fall * 4 + chance(i + 2)) * TAU),
					},
					() => {
						ctx.fillStyle = CONFETTI[i % CONFETTI.length];
						ctx.fillRect(-2.6, -1.7, 5.2, 3.4);
					},
				);
			});
		},
	},
	{
		key: "confetti-pop",
		name: "Confetti burst",
		group: "party",
		tags: "confetti burst party celebrate confete explosao festa parabens",
		seconds: 1.8,
		ratio: 1.4,
		still: 0.3,
		draw: (ctx, t) => {
			const out = easeOut(part(t, 0, 0.55));
			for (let i = 0; i < 60; i++) {
				const angle = -TAU / 4 + (chance(i) - 0.5) * 2.4;
				const reach = (30 + 70 * chance(i + 4)) * out;
				place(
					ctx,
					{
						x: Math.cos(angle) * reach,
						y: 44 + Math.sin(angle) * reach + 60 * t * t,
						turn: chance(i + 8) + t * 2,
						scaleY: Math.cos((t * 3 + chance(i + 2)) * TAU),
						alpha: t === 0 ? 0 : 1 - part(t, 0.7, 1),
					},
					() => {
						ctx.fillStyle = CONFETTI[i % CONFETTI.length];
						if (i % 4 === 0) {
							circle(ctx, 0, 0, 2.2);
							ctx.fill();
						} else {
							ctx.fillRect(-3, -2, 6, 4);
						}
					},
				);
			}
		},
	},
	{
		key: "fireworks",
		name: "Fireworks",
		group: "party",
		tags: "fireworks new year celebrate fogos artificio ano novo festa",
		seconds: 2.4,
		ratio: 1.5,
		still: 0.2,
		draw: (ctx, t) => {
			const spots = [
				[-34, -12, "#f472b6"],
				[32, -20, "#facc15"],
				[4, 12, "#60a5fa"],
			] as const;
			stream(t, 3, (go, i) => {
				const [x, y, color] = spots[i];
				const out = easeOut(part(go, 0, 0.5));
				const tail = easeOut(part(go, 0.08, 0.62));
				for (let ray = 0; ray < 14; ray++) {
					const angle = (ray / 14) * TAU;
					const far = ray % 2 ? 24 : 32;
					ctx.beginPath();
					ctx.moveTo(
						x + Math.cos(angle) * far * tail,
						y + Math.sin(angle) * far * tail + 8 * go * go,
					);
					ctx.lineTo(
						x + Math.cos(angle) * far * out,
						y + Math.sin(angle) * far * out + 8 * go * go,
					);
					ctx.save();
					ctx.globalAlpha *= go < 0.02 ? 0 : 1 - part(go, 0.4, 0.75);
					paint(ctx, { line: color, width: 1.2 });
					ctx.restore();
				}
			});
		},
	},
	{
		key: "balloons",
		name: "Balloons",
		group: "party",
		tags: "balloons birthday party baloes bexiga aniversario festa",
		seconds: 3,
		draw: (ctx, t) => {
			const balloons = [
				[-24, -10, "#ef4444"],
				[24, -8, "#3b82f6"],
				[0, -22, "#facc15"],
			] as const;
			balloons.forEach(([x, y, color], i) => {
				const sway = wave(t, 1, i / 3);
				const top = { x: x + sway * 2.5, y: y + 2 * wave(t, 1, i / 3 + 0.2) };
				ctx.beginPath();
				ctx.moveTo(top.x, top.y + 20);
				ctx.quadraticCurveTo(x * 0.6 - sway * 4, 26, 0, 46);
				ctx.strokeStyle = "#d6d3d1";
				ctx.lineWidth = 1.2;
				ctx.stroke();
				place(ctx, { ...top, turn: sway * 0.015 }, () => {
					polygon(ctx, [0, 17, -4, 23, 4, 23]);
					paint(ctx, { fill: color });
					ctx.beginPath();
					ctx.ellipse(0, 0, 16, 19.5, 0, 0, TAU);
					paint(ctx, { fill: color });
					ctx.beginPath();
					ctx.ellipse(-6, -8, 2.6, 5, 0.45, 0, TAU);
					paint(ctx, { fill: "rgba(255,255,255,0.65)" });
				});
			});
		},
	},
	{
		key: "music-notes",
		name: "Music notes",
		group: "party",
		tags: "music notes song dance musica notas danca",
		seconds: 2.4,
		draw: (ctx, t) => {
			const colors = ["#a855f7", "#ec4899", "#0ea5e9", "#f59e0b"];
			stream(t, 4, (go, i) => {
				place(
					ctx,
					{
						x: -14 + (i % 2) * 24 + 10 * wave(go, 1, i / 4),
						y: 36 - go * 72,
						scale: 1.15,
						turn: 0.04 * wave(go, 1.5),
						alpha: fadeEnds(go),
					},
					() => {
						note(ctx, i % 2 === 0);
						paint(ctx, { fill: colors[i], line: "#ffffff", width: 1.6 });
					},
				);
			});
		},
	},
	{
		key: "money-rain",
		name: "Money rain",
		group: "party",
		tags: "money rain cash rich dinheiro chuva rico notas",
		seconds: 2.4,
		ratio: 1.5,
		draw: (ctx, t) => {
			stream(t, 14, (go, i) => {
				const fall = (go + chance(i + 30)) % 1;
				place(
					ctx,
					{
						x: (chance(i) - 0.5) * 132 + 7 * wave(fall, 1, chance(i + 3)),
						y: -62 + fall * 124,
						turn: 0.08 * wave(fall, 2, chance(i + 5)),
						scaleY: 0.55 + 0.45 * Math.cos((fall * 2 + chance(i + 2)) * TAU),
					},
					() => {
						ctx.beginPath();
						ctx.roundRect(-12, -6.5, 24, 13, 1.5);
						paint(ctx, { fill: "#4ade80", line: "#166534", width: 0.9 });
						circle(ctx, 0, 0, 3.8);
						paint(ctx, { fill: "#166534" });
					},
				);
			});
		},
	},
	{
		key: "crown",
		name: "Crown",
		group: "party",
		tags: "crown king queen winner coroa rei rainha vencedor",
		seconds: 2.4,
		still: 0.55,
		draw: (ctx, t) => {
			const land = part(t, 0, 0.2);
			const drop = land < 1 ? (1 - easeOut(land)) * -50 : 0;
			place(
				ctx,
				{
					y: 4 + drop,
					turn: 0.015 * wave(t, 2) * part(t, 0.15, 0.3),
					alpha: Math.min(land * 4, 1 - part(t, 0.92, 1)),
				},
				() => {
					polygon(
						ctx,
						[-34, 26, -40, -16, -19, 4, 0, -30, 19, 4, 40, -16, 34, 26],
					);
					paint(ctx, { fill: GOLD, width: 2.6 });
					for (const [x, y] of [
						[-40, -18],
						[0, -32],
						[40, -18],
					]) {
						circle(ctx, x, y, 4.5);
						paint(ctx, { fill: "#ef4444", width: 1.8 });
					}
					circle(ctx, 0, 15, 5);
					paint(ctx, { fill: "#3b82f6", width: 1.6 });
				},
			);
			const shine = Math.sin(part(t, 0.4, 0.7) * Math.PI);
			place(ctx, { x: 22, y: -18, scale: shine, turn: t }, () => {
				glint(ctx, 13);
				paint(ctx, { fill: "#ffffff" });
			});
		},
	},
];

const sparkleStickers: MotionSticker[] = [
	{
		key: "sparkles",
		name: "Sparkles",
		group: "sparkle",
		tags: "sparkles shine glitter brilho brilhos estrelas",
		seconds: 1.8,
		draw: (ctx, t) => {
			const spots = [
				[-6, 4, 32],
				[27, -24, 17],
				[-30, -26, 13],
				[26, 28, 12],
			];
			spots.forEach(([x, y, r], i) => {
				const size = 0.55 + 0.45 * wave(t, 1, i * 0.27);
				place(ctx, { x, y, scale: size }, () => {
					glint(ctx, r);
					paint(ctx, { fill: i % 2 ? "#ffffff" : "#fff3b0" });
				});
			});
		},
	},
	{
		key: "twinkle-field",
		name: "Twinkling stars",
		group: "sparkle",
		tags: "twinkle stars glitter night estrelas piscando brilho noite",
		seconds: 2.4,
		ratio: 16 / 9,
		draw: (ctx, t) => {
			for (let i = 0; i < 34; i++) {
				const lit = Math.max(0, wave(t, 1 + (i % 2), chance(i + 7)));
				place(
					ctx,
					{
						x: (chance(i) - 0.5) * 168,
						y: (chance(i + 50) - 0.5) * 90,
						scale: lit * (0.5 + 0.9 * chance(i + 90)),
					},
					() => {
						glint(ctx, 8);
						paint(ctx, { fill: i % 3 ? "#ffffff" : "#ffe58a" });
					},
				);
			}
		},
	},
	{
		key: "star-spin",
		name: "Spinning star",
		group: "sparkle",
		tags: "star spin gold estrela girando dourada",
		seconds: 2,
		draw: (ctx, t) => {
			const spin = easeInOut(part(t, 0.2, 0.7));
			place(ctx, { turn: spin, scale: 0.94 + 0.08 * wave(t, 2), y: 2 }, () => {
				star(ctx, { r: 41, inner: 0.5 });
				paint(ctx, { fill: "#facc15", line: "#ffffff", width: 3.5 });
			});
		},
	},
	{
		key: "five-stars",
		name: "Five stars",
		group: "sparkle",
		tags: "five stars rating review cinco estrelas avaliacao nota",
		seconds: 2.8,
		ratio: 4.4,
		still: 0.7,
		draw: (ctx, t) => {
			for (let i = 0; i < 5; i++) {
				place(ctx, { x: (i - 2) * 85, y: 3 }, () => {
					star(ctx, { r: 38, inner: 0.5 });
					paint(ctx, { fill: "#57534e", line: INK, width: 2 });
					const from = 0.06 + i * 0.09;
					const fill =
						overshoot(part(t, from, from + 0.12)) *
						(1 - easeOut(part(t, 0.92, 1)));
					place(ctx, { scale: fill }, () => {
						star(ctx, { r: 38, inner: 0.5 });
						paint(ctx, { fill: "#facc15" });
					});
				});
			}
		},
	},
	{
		key: "light-rays",
		name: "Light rays",
		group: "sparkle",
		tags: "rays light sun glow raios luz sol destaque",
		seconds: 4,
		draw: (ctx, t) => {
			const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 49);
			glow.addColorStop(0, "rgba(255,244,180,0.95)");
			glow.addColorStop(1, "rgba(255,224,90,0)");
			place(ctx, { turn: t / 6 }, () => {
				ctx.fillStyle = glow;
				for (let i = 0; i < 12; i++) {
					ctx.beginPath();
					ctx.moveTo(0, 0);
					ctx.arc(0, 0, 50, (i / 12) * TAU, ((i + 0.5) / 12) * TAU);
					ctx.fill();
				}
			});
		},
	},
	{
		key: "snow",
		name: "Snow",
		group: "sparkle",
		tags: "snow winter christmas neve inverno natal",
		seconds: 4,
		ratio: 16 / 9,
		draw: (ctx, t) => {
			stream(t, 60, (go, i) => {
				const fall = (go + chance(i + 60)) % 1;
				circle(
					ctx,
					(chance(i) - 0.5) * 178 + 6 * wave(fall, 1, chance(i + 5)),
					-54 + fall * 108,
					0.8 + 1.8 * chance(i + 12),
				);
				paint(ctx, { fill: "#ffffff" });
			});
		},
	},
	{
		key: "bubbles",
		name: "Bubbles",
		group: "sparkle",
		tags: "bubbles soap water bolhas sabao agua",
		seconds: 3.6,
		draw: (ctx, t) => {
			stream(t, 8, (go, i) => {
				const r = 4 + 7 * chance(i + 12);
				place(
					ctx,
					{
						x: (chance(i) - 0.5) * 66 + 5 * wave(go, 2, chance(i + 5)),
						y: 46 - go * 84,
						alpha: fadeEnds(go),
					},
					() => {
						circle(ctx, 0, 0, r);
						paint(ctx, {
							fill: "rgba(186,230,253,0.28)",
							line: "rgba(255,255,255,0.9)",
							width: 0.7,
						});
						ctx.beginPath();
						ctx.arc(0, 0, r * 0.62, 3.4, 4.5);
						paint(ctx, { line: "#ffffff", width: 0.9 });
					},
				);
			});
		},
	},
	{
		key: "magic-dust",
		name: "Magic swirl",
		group: "sparkle",
		tags: "magic swirl dust spell magica po feitico",
		seconds: 1.8,
		still: 0.4,
		draw: (ctx, t) => {
			for (let i = 0; i < 26; i++) {
				const behind = (t - i * 0.016 + 1) % 1;
				const reach = 39 * (0.94 + 0.12 * chance(i));
				place(
					ctx,
					{
						x: Math.cos(behind * TAU) * reach,
						y: Math.sin(behind * TAU) * reach,
						scale: 1 - i / 26,
						alpha: 1 - i / 26,
						turn: chance(i + 4),
					},
					() => {
						glint(ctx, i === 0 ? 11 : 5 + 5 * chance(i + 8));
						paint(ctx, { fill: i % 2 ? "#c4b5fd" : "#fff7cc" });
					},
				);
			}
		},
	},
];

/** A banana that stands up, curving to the left. */
function banana(ctx: Ctx): void {
	ctx.beginPath();
	ctx.moveTo(7, -40);
	ctx.bezierCurveTo(30, -18, 30, 22, -6, 38);
	ctx.bezierCurveTo(-11, 40, -16, 37, -14, 33);
	ctx.bezierCurveTo(4, 18, 6, -10, -1, -36);
	ctx.closePath();
	paint(ctx, { fill: "#ffd60a", width: 2.4 });
	ctx.beginPath();
	ctx.moveTo(8, -28);
	ctx.bezierCurveTo(21, -8, 17, 16, -4, 32);
	ctx.strokeStyle = "#eab308";
	ctx.lineWidth = 2.4;
	ctx.stroke();
	polygon(ctx, [7, -40, -1, -36, -2, -46, 5, -47]);
	paint(ctx, { fill: "#854d0e", width: 2 });
	circle(ctx, -12, 36, 2.4);
	paint(ctx, { fill: "#854d0e" });
}

function face(ctx: Ctx, isHappy: boolean): void {
	for (const x of [6, 15]) {
		circle(ctx, x, -8, 3.4);
		paint(ctx, { fill: "#ffffff", width: 1 });
		circle(ctx, x + 0.6, -7.6, 1.5);
		paint(ctx, { fill: INK });
	}
	ctx.beginPath();
	if (isHappy) {
		ctx.arc(10, 1, 5, 0.1, Math.PI - 0.1);
		ctx.closePath();
		paint(ctx, { fill: "#b91c1c", width: 1 });
	} else {
		ctx.arc(10, 6, 4, Math.PI + 0.3, -0.3);
		paint(ctx, { width: 1.1 });
	}
}

function limb(ctx: Ctx, points: readonly number[]): void {
	ctx.beginPath();
	for (let i = 0; i < points.length; i += 2) {
		ctx.lineTo(points[i], points[i + 1]);
	}
	paint(ctx, { width: 1.7 });
	circle(ctx, points[points.length - 2], points[points.length - 1], 3.2);
	paint(ctx, { fill: "#ffffff", width: 1.2 });
}

const bananaStickers: MotionSticker[] = [
	{
		key: "banana-dance",
		name: "Dancing banana",
		group: "banana",
		tags: "banana dance funny dancando engracado",
		seconds: 1,
		draw: (ctx, t) => {
			const beat = wave(t);
			const hop = Math.abs(wave(t)) * 5;
			place(ctx, { x: beat * 5 - 4, y: -hop + 2, scale: 0.84 }, () => {
				limb(ctx, [2, 28, 0 - beat * 2, 40, -6, 48 + (beat > 0 ? -6 : hop)]);
				limb(ctx, [12, 24, 16, 36, 20, 48 + (beat > 0 ? hop : -6)]);
				place(ctx, { turn: beat * 0.045 }, () => {
					limb(ctx, [2, 2, -14, 4 - beat * 12, -24, -4 - beat * 22]);
					banana(ctx);
					face(ctx, true);
					limb(ctx, [23, 4, 36, 4 + beat * 12, 46, -4 + beat * 22]);
				});
			});
		},
	},
	{
		key: "banana-spin",
		name: "Spinning banana",
		group: "banana",
		tags: "banana spin rotate girando rodando",
		seconds: 1.2,
		draw: (ctx, t) => {
			place(ctx, { turn: t, scale: 0.92 }, () => {
				ctx.translate(-7, 3);
				banana(ctx);
			});
		},
	},
	{
		key: "banana-rain",
		name: "Banana rain",
		group: "banana",
		tags: "banana rain chuva caindo",
		seconds: 2.4,
		ratio: 16 / 9,
		draw: (ctx, t) => {
			stream(t, 18, (go, i) => {
				const fall = (go + chance(i + 33)) % 1;
				place(
					ctx,
					{
						x: (chance(i) - 0.5) * 168,
						y: -66 + fall * 132,
						turn: chance(i + 5) + (i % 2 ? fall : -fall),
						scale: 0.2 + 0.12 * chance(i + 9),
					},
					() => banana(ctx),
				);
			});
		},
	},
	{
		key: "banana-peel",
		name: "Slipping banana",
		group: "banana",
		tags: "banana slip fall fail escorregar cair tombo",
		seconds: 2,
		ratio: 1.3,
		still: 0.15,
		draw: (ctx, t) => {
			const walk = part(t, 0, 0.35);
			const slip = easeOut(part(t, 0.35, 0.55));
			const back = part(t, 0.85, 1);
			const step = walk < 1 ? wave(walk, 2) : 0;
			place(
				ctx,
				{
					x: -40 + walk * 34 + slip * 10,
					y: 4 - Math.sin(slip * Math.PI) * 18 + slip * 18,
					turn: -slip * 0.27 + step * 0.02,
					scale: 0.72,
					alpha: Math.min(1, walk * 6) * (1 - back),
				},
				() => {
					limb(ctx, [2, 28, 0 - step * 5, 40, -2 - step * 9, 50]);
					limb(ctx, [12, 24, 14 + step * 5, 38, 16 + step * 9, 50]);
					banana(ctx);
					face(ctx, slip === 0);
				},
			);
			place(
				ctx,
				{ x: 20 + slip * 22, y: 40, scale: 0.8, alpha: 1 - back },
				() => {
					ctx.beginPath();
					ctx.moveTo(0, -14);
					ctx.quadraticCurveTo(-6, 0, -22, 4);
					ctx.quadraticCurveTo(-10, 8, -3, 2);
					ctx.quadraticCurveTo(0, 9, 4, 2);
					ctx.quadraticCurveTo(12, 8, 22, 3);
					ctx.quadraticCurveTo(7, 0, 0, -14);
					ctx.closePath();
					paint(ctx, { fill: "#ffd60a", width: 1.8 });
				},
			);
		},
	},
	{
		key: "banana-peek",
		name: "Peeking banana",
		group: "banana",
		tags: "banana peek hello surprise espiando oi surpresa",
		seconds: 2.6,
		still: 0.4,
		draw: (ctx, t) => {
			const up = popInOut(t, 0.18, 0.86);
			ctx.save();
			ctx.beginPath();
			ctx.rect(-50, -50, 100, 100);
			ctx.clip();
			place(
				ctx,
				{ x: -8, y: 104 - up * 80, turn: 0.02 * wave(t, 3), scale: 1.35 },
				() => {
					banana(ctx);
					face(ctx, true);
					const hello = wave(t, 6) * 5;
					limb(ctx, [23, 2, 32, -8, 33 + hello, -22]);
				},
			);
			ctx.restore();
		},
	},
];

export const festiveStickers: MotionSticker[] = [
	...loveStickers,
	...partyStickers,
	...sparkleStickers,
	...bananaStickers,
];
