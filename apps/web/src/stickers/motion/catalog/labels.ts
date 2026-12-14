import {
	box,
	HAND_FONT,
	INK,
	paint,
	part,
	place,
	polygon,
	popInOut,
	star,
	strokePart,
	UI_FONT,
	wave,
	write,
} from "../draw";
import type { MotionSticker } from "../types";

interface Label {
	key: string;
	name: string;
	text: string;
	tags: string;
	color: string;
	ink?: string;
	ratio?: number;
}

/** A round seal whose edge turns behind the words. */
const seal = ({
	key,
	name,
	text,
	tags,
	color,
	ink = "#ffffff",
}: Label): MotionSticker => ({
	key,
	name,
	group: "labels",
	tags,
	seconds: 4,
	still: 0,
	fonts: [UI_FONT],
	draw: (ctx, t) => {
		place(ctx, { turn: t / 4 }, () => {
			star(ctx, { r: 48, points: 16, inner: 0.87 });
			paint(ctx, { fill: color });
		});
		place(
			ctx,
			{ turn: -0.03 + 0.012 * wave(t, 2), scale: 1 + 0.05 * wave(t, 4) },
			() => write(ctx, text, { size: 30, fill: ink, maxWidth: 68 }),
		);
	},
});

/** A label that jumps in, with a shine passing over it. */
const tag = ({
	key,
	name,
	text,
	tags,
	color,
	ink = "#ffffff",
	ratio = 2.6,
}: Label): MotionSticker => ({
	key,
	name,
	group: "labels",
	tags,
	seconds: 2.8,
	ratio,
	still: 0.2,
	fonts: [UI_FONT],
	draw: (ctx, t) => {
		const half = 50 * ratio - 8;
		const shine = part(t, 0.35, 0.65);
		place(ctx, { scale: popInOut(t, 0.14, 0.92), turn: -0.01 }, () => {
			box(ctx, -half, -32, half * 2, 64, 10);
			paint(ctx, { fill: color });
			ctx.save();
			ctx.clip();
			const x = -half - 40 + shine * (half * 2 + 80);
			polygon(ctx, [x - 14, 34, x + 8, -34, x + 26, -34, x + 4, 34]);
			paint(ctx, { fill: "rgba(255,255,255,0.45)" });
			ctx.restore();
			write(ctx, text, { size: 38, fill: ink, maxWidth: half * 2 - 24 });
		});
	},
});

/** Handwriting with a line that gets drawn under it. */
const handwritten = ({
	key,
	name,
	text,
	tags,
	color,
	ratio = 2.8,
}: Label): MotionSticker => ({
	key,
	name,
	group: "labels",
	tags,
	seconds: 2.6,
	ratio,
	still: 0.75,
	fonts: [HAND_FONT],
	draw: (ctx, t) => {
		const half = 50 * ratio - 12;
		place(
			ctx,
			{
				y: -8,
				// In steps, like a drawing made frame by frame.
				turn: -0.008 + 0.006 * wave(Math.floor(t * 12) / 12, 3),
				scale: popInOut(t, 0.14, 0.93),
			},
			() =>
				write(ctx, text, {
					size: 52,
					font: HAND_FONT,
					width: 3,
					maxWidth: half * 2,
				}),
		);
		ctx.save();
		ctx.globalAlpha *= 1 - part(t, 0.92, 1);
		ctx.beginPath();
		ctx.moveTo(-half * 0.85, 33);
		ctx.quadraticCurveTo(0, 23, half * 0.85, 30);
		ctx.quadraticCurveTo(0, 31, -half * 0.5, 41);
		strokePart(ctx, {
			length: half * 3.2,
			shown: part(t, 0.15, 0.5),
			color,
			width: 5.5,
		});
		ctx.restore();
	},
});

export const labelStickers: MotionSticker[] = [
	seal({
		key: "new",
		name: "New",
		text: "NEW",
		tags: "new novo novidade",
		color: "#ef4444",
	}),
	seal({
		key: "novo",
		name: "Novo",
		text: "NOVO",
		tags: "new novo novidade",
		color: "#ef4444",
	}),
	seal({
		key: "sale",
		name: "Sale",
		text: "SALE",
		tags: "sale discount promocao desconto",
		color: "#facc15",
		ink: INK,
	}),
	seal({
		key: "promo",
		name: "Promo",
		text: "PROMO",
		tags: "sale promo promocao desconto oferta",
		color: "#facc15",
		ink: INK,
	}),
	seal({
		key: "free",
		name: "Free",
		text: "FREE",
		tags: "free gratis gratuito",
		color: "#16a34a",
	}),
	seal({
		key: "gratis",
		name: "Grátis",
		text: "GRÁTIS",
		tags: "free gratis gratuito",
		color: "#16a34a",
	}),
	tag({
		key: "link-in-bio",
		name: "Link in bio",
		text: "LINK IN BIO",
		tags: "link bio profile perfil",
		color: "#7c3aed",
		ratio: 3.2,
	}),
	tag({
		key: "link-na-bio",
		name: "Link na bio",
		text: "LINK NA BIO",
		tags: "link bio perfil",
		color: "#7c3aed",
		ratio: 3.2,
	}),
	tag({
		key: "part-2",
		name: "Part 2",
		text: "PART 2",
		tags: "part two continue parte continua",
		color: "#0ea5e9",
	}),
	tag({
		key: "parte-2",
		name: "Parte 2",
		text: "PARTE 2",
		tags: "part two parte continua continuacao",
		color: "#0ea5e9",
	}),
	tag({
		key: "breaking",
		name: "Breaking news",
		text: "BREAKING NEWS",
		tags: "news urgent noticia urgente jornal",
		color: "#b91c1c",
		ratio: 3.8,
	}),
	tag({
		key: "urgente",
		name: "Urgente",
		text: "URGENTE",
		tags: "breaking news urgent noticia urgente jornal",
		color: "#b91c1c",
		ratio: 3,
	}),
	tag({
		key: "spoiler",
		name: "Spoiler",
		text: "SPOILER",
		tags: "spoiler alert alerta cuidado",
		color: INK,
		ink: "#facc15",
	}),
	handwritten({
		key: "wait",
		name: "Wait for it",
		text: "wait for it",
		tags: "wait end espera final",
		color: "#f97316",
	}),
	handwritten({
		key: "espera",
		name: "Espera o final",
		text: "espera o final",
		tags: "wait end espera final",
		color: "#f97316",
		ratio: 3.6,
	}),
	handwritten({
		key: "pov",
		name: "POV",
		text: "POV:",
		tags: "pov point view ponto vista",
		color: "#ec4899",
		ratio: 1.9,
	}),
];
