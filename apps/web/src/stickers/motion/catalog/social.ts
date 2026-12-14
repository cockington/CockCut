import {
	box,
	circle,
	type Ctx,
	easeInOut,
	easeOut,
	heart,
	overshoot,
	paint,
	part,
	place,
	polygon,
	popInOut,
	strokePart,
	TAU,
	UI_FONT,
	wave,
	write,
} from "../draw";
import type { MotionSticker } from "../types";

const RED = "#ff0033";
const WHITE = "#ffffff";

function bell(ctx: Ctx, r: number, fill: string, t: number): void {
	const swing = wave(t, 4) * (1 - t) * 0.06;
	place(ctx, { y: -r * 0.8, turn: swing }, () => {
		ctx.translate(0, r * 0.8);
		circle(ctx, -swing * r * 6, r * 0.82, r * 0.24);
		paint(ctx, { fill });
		ctx.beginPath();
		ctx.moveTo(-r * 0.95, r * 0.65);
		ctx.quadraticCurveTo(-r * 0.62, r * 0.35, -r * 0.62, -r * 0.1);
		ctx.bezierCurveTo(-r * 0.62, -r, r * 0.62, -r, r * 0.62, -r * 0.1);
		ctx.quadraticCurveTo(r * 0.62, r * 0.35, r * 0.95, r * 0.65);
		ctx.closePath();
		paint(ctx, { fill });
		circle(ctx, 0, -r * 0.84, r * 0.16);
		paint(ctx, { fill });
	});
}

function pointer(ctx: Ctx): void {
	polygon(ctx, [0, 0, 0, 26, 6, 20.5, 10, 29, 14.5, 27, 10.5, 18.5, 19, 18.5]);
	paint(ctx, { fill: WHITE, width: 1.6 });
}

/** A button that gets clicked and then says something else. */
function button({
	key,
	name,
	tags,
	before,
	after,
	color,
	hasBell = false,
}: {
	key: string;
	name: string;
	tags: string;
	before: string;
	after: string;
	color: string;
	hasBell?: boolean;
}): MotionSticker {
	return {
		key,
		name,
		group: "social",
		tags,
		seconds: 3.2,
		ratio: 3.4,
		still: 0.2,
		fonts: [UI_FONT],
		draw: (ctx, t) => {
			const isClicked = t >= 0.45;
			const press = 1 - 0.08 * Math.sin(part(t, 0.4, 0.5) * Math.PI);
			place(ctx, { scale: popInOut(t, 0.12, 0.92) * press }, () => {
				box(ctx, -150, -33, 300, 66, 33);
				paint(ctx, { fill: isClicked ? "#e7e5e4" : color });
				const ink = isClicked ? "#44403c" : WHITE;
				write(ctx, isClicked ? after : before, {
					x: hasBell ? -22 : 0,
					size: 33,
					fill: ink,
					maxWidth: hasBell ? 215 : 265,
				});
				if (hasBell) {
					place(ctx, { x: 115, y: -2 }, () =>
						bell(ctx, 16, ink, isClicked ? part(t, 0.5, 0.85) : 1),
					);
				}
			});
			const away =
				1 - easeOut(part(t, 0.15, 0.38)) + easeInOut(part(t, 0.55, 0.75));
			place(
				ctx,
				{
					x: 72 + away * 60,
					y: 8 + away * 30,
					scale: 1.25 * press,
					alpha: 1 - away,
				},
				() => pointer(ctx),
			);
		},
	};
}

/** A small message that comes up with an icon and a number. */
function counter({
	key,
	name,
	tags,
	color,
	icon,
}: {
	key: string;
	name: string;
	tags: string;
	color: string;
	icon: (ctx: Ctx) => void;
}): MotionSticker {
	return {
		key,
		name,
		group: "social",
		tags,
		seconds: 2.4,
		ratio: 1.5,
		still: 0.7,
		fonts: [UI_FONT],
		draw: (ctx, t) => {
			const count = Math.max(1, Math.round(99 * easeOut(part(t, 0.12, 0.6))));
			place(ctx, { y: 38, scale: popInOut(t, 0.16, 0.9) }, () => {
				ctx.translate(0, -40);
				polygon(ctx, [-12, 24, 12, 24, 0, 40]);
				paint(ctx, { fill: color });
				box(ctx, -64, -34, 128, 62, 16);
				paint(ctx, { fill: color });
				place(
					ctx,
					{ x: -31, y: -3, scale: 1 + 0.1 * wave(t, 6) * (1 - t) },
					() => icon(ctx),
				);
				write(ctx, count >= 99 ? "99+" : String(count), {
					x: 21,
					y: -3,
					size: 34,
					maxWidth: 66,
				});
			});
		},
	};
}

/** A red badge with a light that blinks. */
function onAir({
	key,
	name,
	text,
	tags,
	ratio,
}: {
	key: string;
	name: string;
	text: string;
	tags: string;
	ratio: number;
}): MotionSticker {
	return {
		key,
		name,
		group: "social",
		tags,
		seconds: 1.6,
		ratio,
		still: 0.1,
		fonts: [UI_FONT],
		draw: (ctx, t) => {
			const half = 50 * ratio - 4;
			box(ctx, -half, -30, half * 2, 60, 12);
			paint(ctx, { fill: RED });
			circle(ctx, -half + 27, 0, 10);
			ctx.save();
			ctx.globalAlpha *= 0.65 + 0.35 * Math.cos(t * TAU);
			paint(ctx, { fill: WHITE });
			ctx.restore();
			write(ctx, text, { x: 18, size: 38, maxWidth: half * 2 - 66 });
		},
	};
}

/** Arrows that climb over a short call to swipe. */
function swipe({
	key,
	name,
	text,
	tags,
}: {
	key: string;
	name: string;
	text: string;
	tags: string;
}): MotionSticker {
	return {
		key,
		name,
		group: "social",
		tags,
		seconds: 1.4,
		ratio: 1.7,
		still: 0.15,
		fonts: [UI_FONT],
		draw: (ctx, t) => {
			for (let i = 0; i < 3; i++) {
				const step = (t + i / 3) % 1;
				const y = 0 - step * 40;
				place(ctx, { y, alpha: Math.sin(step * Math.PI) }, () => {
					ctx.beginPath();
					ctx.moveTo(-15, 7);
					ctx.lineTo(0, -6);
					ctx.lineTo(15, 7);
					paint(ctx, { line: WHITE, width: 3.5 });
				});
			}
			box(ctx, -82, 13, 164, 34, 17);
			paint(ctx, { fill: WHITE });
			write(ctx, text, { y: 30, size: 19, fill: "#1c1917", maxWidth: 142 });
		},
	};
}

const CHART = [16, 25, 22, 38, 52, 72];

export const socialStickers: MotionSticker[] = [
	button({
		key: "subscribe",
		name: "Subscribe",
		tags: "subscribe button bell youtube channel inscrever canal botao sino",
		before: "SUBSCRIBE",
		after: "SUBSCRIBED",
		color: RED,
		hasBell: true,
	}),
	button({
		key: "inscreva-se",
		name: "Inscreva-se",
		tags: "subscribe youtube inscrever inscreva-se inscrito canal botao sino",
		before: "INSCREVA-SE",
		after: "INSCRITO",
		color: RED,
		hasBell: true,
	}),
	button({
		key: "follow",
		name: "Follow",
		tags: "follow button tiktok instagram seguir botao",
		before: "Follow",
		after: "Following",
		color: "#fe2c55",
	}),
	button({
		key: "seguir",
		name: "Seguir",
		tags: "follow tiktok instagram seguir siga seguindo botao",
		before: "Seguir",
		after: "Seguindo",
		color: "#fe2c55",
	}),
	counter({
		key: "like-counter",
		name: "Likes",
		tags: "like heart notification counter curtidas coracao notificacao",
		color: "#ff3355",
		icon: (ctx) => {
			heart(ctx, 15);
			paint(ctx, { fill: WHITE });
		},
	}),
	counter({
		key: "follower-counter",
		name: "Followers",
		tags: "followers people notification counter seguidores pessoas notificacao",
		color: "#2f80ff",
		icon: (ctx) => {
			circle(ctx, 0, -8, 8);
			paint(ctx, { fill: WHITE });
			ctx.beginPath();
			ctx.arc(0, 17, 15, Math.PI, 0);
			ctx.closePath();
			paint(ctx, { fill: WHITE });
		},
	}),
	counter({
		key: "comment-counter",
		name: "Comments",
		tags: "comments bubble notification counter comentarios balao notificacao",
		color: "#12b76a",
		icon: (ctx) => {
			box(ctx, -16, -13, 32, 23, 9);
			paint(ctx, { fill: WHITE });
			polygon(ctx, [-9, 8, 2, 8, -9, 18]);
			paint(ctx, { fill: WHITE });
		},
	}),
	{
		key: "like-burst",
		name: "Like",
		group: "social",
		tags: "like heart burst love instagram curtir coracao amei",
		seconds: 1.8,
		still: 0.32,
		draw: (ctx, t) => {
			const burst = easeOut(part(t, 0.12, 0.5));
			for (let i = 0; i < 8; i++) {
				const angle = (i / 8) * TAU + 0.2;
				const reach = 22 + burst * 22;
				circle(
					ctx,
					Math.cos(angle) * reach,
					Math.sin(angle) * reach,
					4 * Math.sin(burst * Math.PI),
				);
				paint(ctx, { fill: i % 2 ? "#ffb020" : "#ff6b8b" });
			}
			place(ctx, { y: 2, scale: popInOut(t, 0.22, 0.88) }, () => {
				heart(ctx, 25 + 1.5 * wave(t, 3));
				paint(ctx, { fill: "#ff2d55", line: WHITE, width: 3 });
			});
		},
	},
	{
		key: "thumbs-like",
		name: "Thumbs up",
		group: "social",
		tags: "like thumb youtube facebook joinha curtir polegar gostei",
		seconds: 1.8,
		still: 0.5,
		draw: (ctx, t) => {
			const lift = overshoot(part(t, 0.1, 0.35)) * (1 - part(t, 0.85, 1));
			circle(ctx, 0, 0, 44);
			paint(ctx, { fill: "#1877f2" });
			place(
				ctx,
				{ y: 2, turn: -0.06 * lift, scale: 0.95 + 0.18 * lift },
				() => {
					box(ctx, -25, -5, 11, 27, 3);
					paint(ctx, { fill: WHITE });
					ctx.beginPath();
					ctx.moveTo(-10, -4);
					ctx.quadraticCurveTo(0, -12, 0, -27);
					ctx.quadraticCurveTo(10, -30, 10, -15);
					ctx.lineTo(8, -6);
					ctx.lineTo(21, -6);
					ctx.quadraticCurveTo(28, -5, 25.5, 2);
					ctx.lineTo(20, 17);
					ctx.quadraticCurveTo(18, 22, 12, 22);
					ctx.lineTo(-10, 22);
					ctx.closePath();
					paint(ctx, { fill: WHITE });
				},
			);
		},
	},
	{
		key: "bell",
		name: "Bell",
		group: "social",
		tags: "bell notification ring youtube sino sininho notificacao",
		seconds: 1.6,
		still: 0.2,
		draw: (ctx, t) => {
			bell(ctx, 31, "#ffc83d", t);
			const ring = part(t, 0, 0.6);
			for (const middle of [0, Math.PI]) {
				for (const r of [36, 43]) {
					ctx.beginPath();
					ctx.arc(0, -4, r + ring * 5, middle - 0.35, middle + 0.35);
					ctx.save();
					ctx.globalAlpha *= Math.sin(ring * Math.PI);
					paint(ctx, { line: "#ffc83d", width: 1.6 });
					ctx.restore();
				}
			}
		},
	},
	onAir({
		key: "live",
		name: "Live",
		text: "LIVE",
		tags: "live badge stream ao vivo transmissao",
		ratio: 1.9,
	}),
	onAir({
		key: "ao-vivo",
		name: "Ao vivo",
		text: "AO VIVO",
		tags: "live ao vivo transmissao",
		ratio: 2.6,
	}),
	{
		key: "rec",
		name: "Recording",
		group: "social",
		tags: "rec recording camera viewfinder gravando gravacao visor",
		seconds: 1.2,
		ratio: 16 / 9,
		still: 0.1,
		fonts: [UI_FONT],
		draw: (ctx, t) => {
			for (const x of [-1, 1]) {
				for (const y of [-1, 1]) {
					ctx.beginPath();
					ctx.moveTo(x * 84, y * 26);
					ctx.lineTo(x * 84, y * 45);
					ctx.lineTo(x * 64, y * 45);
					paint(ctx, { line: WHITE, width: 1.4 });
				}
			}
			if (t < 0.5) {
				circle(ctx, -70, -31, 5);
				paint(ctx, { fill: RED });
			}
			write(ctx, "REC", { x: -46, y: -31, size: 14 });
		},
	},
	{
		key: "typing",
		name: "Typing",
		group: "social",
		tags: "typing message chat bubble dots digitando mensagem balao",
		seconds: 1.2,
		ratio: 1.5,
		still: 0.2,
		draw: (ctx, t) => {
			polygon(ctx, [-50, 10, -20, 22, -62, 38]);
			paint(ctx, { fill: "#e9e9eb" });
			box(ctx, -60, -34, 120, 66, 32);
			paint(ctx, { fill: "#e9e9eb" });
			for (let i = 0; i < 3; i++) {
				const up = Math.max(0, wave(t, 1, -i * 0.14));
				circle(ctx, (i - 1) * 26, -1 - up * 10, 8);
				paint(ctx, { fill: up > 0.1 ? "#6b7280" : "#a1a1aa" });
			}
		},
	},
	swipe({
		key: "swipe-up",
		name: "Swipe up",
		text: "SWIPE UP",
		tags: "swipe up story arraste cima",
	}),
	swipe({
		key: "arraste-pra-cima",
		name: "Arraste pra cima",
		text: "ARRASTE PRA CIMA",
		tags: "swipe up story arraste arrasta cima",
	}),
	{
		key: "share",
		name: "Share",
		group: "social",
		tags: "share send paper plane compartilhar enviar aviao papel",
		seconds: 2,
		still: 0.4,
		draw: (ctx, t) => {
			const fly = easeInOut(part(t, 0.5, 0.75));
			const back = easeOut(part(t, 0.75, 1));
			const away = fly < 1 ? fly : back - 1;
			circle(ctx, 0, 0, 44);
			paint(ctx, { fill: "#25d366" });
			ctx.save();
			ctx.clip();
			place(
				ctx,
				{ x: away * 90 - 2, y: 2 - away * 70 + 2 * wave(t, 2), scale: 1.05 },
				() => {
					polygon(ctx, [-27, 2, 28, -24, 4, 28, -4, 8]);
					paint(ctx, { fill: WHITE });
					polygon(ctx, [-4, 8, 28, -24, 2, 13, 4, 28]);
					paint(ctx, { fill: "#b7ecca" });
				},
			);
			ctx.restore();
		},
	},
	{
		key: "view-counter",
		name: "Going viral",
		group: "social",
		tags: "viral views chart growth visualizacoes grafico crescimento",
		seconds: 2.6,
		ratio: 1.2,
		still: 0.85,
		draw: (ctx, t) => {
			const leave = 1 - easeOut(part(t, 0.92, 1));
			CHART.forEach((height, i) => {
				const size =
					height * overshoot(part(t, i * 0.07, i * 0.07 + 0.2)) * leave;
				box(ctx, -53 + i * 18, 44 - size, 14, size, 3);
				paint(ctx, { fill: i === CHART.length - 1 ? "#22c55e" : "#86efac" });
			});
			ctx.save();
			ctx.globalAlpha *= leave;
			ctx.beginPath();
			CHART.forEach((height, i) => {
				ctx.lineTo(-46 + i * 18, 32 - height);
			});
			strokePart(ctx, {
				length: 120,
				shown: easeInOut(part(t, 0.35, 0.75)),
				color: WHITE,
				width: 5,
			});
			ctx.restore();
		},
	},
];
