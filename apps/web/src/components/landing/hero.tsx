"use client";

import { type CSSProperties, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { DEFAULT_LOGO_URL } from "@/site/brand";
import { TRANSITIONS } from "@/transitions";
import { Button } from "../ui/button";
import { Handlebars } from "./handlebars";

const RAIN = Array.from({ length: 22 }, (_, index) => ({
	left: `${(index * 37 + 5) % 100}%`,
	fontSize: `${1.4 + ((index * 7) % 5) * 0.55}rem`,
	animation: `banana-fall ${9 + ((index * 5) % 8)}s linear ${-((index * 11) % 17)}s infinite`,
	"--spin": `${index % 2 ? 620 : -480}deg`,
}));

const CHOP_LINES = [
	"Go on. Chop the banana.",
	"Ouch.",
	"He's still smiling.",
	"He likes it.",
	"That's a lot of potassium.",
	"You have videos to edit, you know.",
	"Banana bread it is.",
	"Please seek help.",
];
const CHOPS_PER_LINE = 3;

const MARQUEE = [
	"100% potassium",
	"No watermark",
	"No account",
	"Nothing gets uploaded",
	"Free as a monkey",
	`${TRANSITIONS.length} slippery transitions`,
];

const FEATURES = [
	{
		icon: "🔪",
		title: "Chop chop",
		text: "Split, trim and shuffle your clips on a proper timeline. No bananas are harmed. Some are.",
	},
	{
		icon: "🍌",
		title: "Slippery transitions",
		text: `${TRANSITIONS.length} of them. Drag one between two clips and slide into the next scene like you stepped on a peel.`,
	},
	{
		icon: "🙈",
		title: "We see nothing",
		text: "Your videos stay on your computer. We couldn't peek at your banana if we wanted to.",
	},
];

export function Hero() {
	return (
		<main className="relative overflow-hidden">
			<BananaRain />
			<section className="relative mx-auto flex min-h-[calc(100svh-4.5rem)] max-w-6xl flex-col items-center justify-center gap-8 px-5 py-12 md:flex-row md:gap-14">
				<div className="flex flex-1 flex-col items-center gap-7 text-center md:items-start md:text-left">
					<div className="font-silly text-5xl leading-tight md:text-7xl">
						<h1>
							Nobody cuts
							<br />a banana like
						</h1>
						<div className="mt-4 w-fit max-md:mx-auto">
							<Handlebars>cockcut</Handlebars>
						</div>
					</div>
					<p className="max-w-md text-lg md:text-xl">
						The video editor with a-peel. Chop your clips, slap on some
						transitions and export, right in your browser.
					</p>
					<Button
						asChild
						size="lg"
						className="font-silly h-14 rounded-full px-8 text-xl transition-transform hover:scale-105 hover:-rotate-2"
					>
						<Link href="/projects">Start chopping</Link>
					</Button>
				</div>
				<ChoppableBanana />
			</section>
			<Marquee />
			<section className="relative mx-auto grid max-w-6xl gap-6 px-5 py-20 md:grid-cols-3">
				{FEATURES.map((feature) => (
					<article
						key={feature.title}
						className="bg-card border-foreground rounded-3xl border-4 p-7 transition-transform even:rotate-2 odd:-rotate-1 hover:rotate-0"
					>
						<div className="text-5xl" aria-hidden="true">
							{feature.icon}
						</div>
						<h2 className="font-silly mt-4 text-2xl">{feature.title}</h2>
						<p className="mt-2 text-base">{feature.text}</p>
					</article>
				))}
			</section>
		</main>
	);
}

function BananaRain() {
	return (
		<div
			className="banana-motion pointer-events-none absolute inset-0 opacity-45 select-none motion-reduce:hidden"
			aria-hidden="true"
		>
			{RAIN.map((style) => (
				<span
					key={style.left}
					className="fixed top-0"
					style={style as CSSProperties}
				>
					🍌
				</span>
			))}
		</div>
	);
}

function ChoppableBanana() {
	const [chops, setChops] = useState(0);
	const line =
		CHOP_LINES[
			Math.min(Math.ceil(chops / CHOPS_PER_LINE), CHOP_LINES.length - 1)
		];

	return (
		<div className="banana-motion relative flex w-full max-w-72 flex-col items-center md:max-w-md">
			<button
				type="button"
				aria-label="Chop the banana"
				className="relative w-full cursor-pointer rounded-full"
				style={{ animation: "banana-wobble 3.2s ease-in-out infinite" }}
				onClick={() => setChops(chops + 1)}
			>
				<span
					key={chops}
					className="block"
					style={{ animation: chops ? "banana-chop 0.4s ease-out" : undefined }}
				>
					<Image
						src={DEFAULT_LOGO_URL}
						alt="A very smug banana with its stem chopped off"
						width={544}
						height={544}
						priority
						className="w-full select-none"
						draggable={false}
					/>
				</span>
			</button>
			{chops > 0 && <Burst key={`burst-${chops}`} />}
			<p className="font-silly mt-3 text-center text-xl" aria-live="polite">
				{line}
			</p>
			<p className="text-muted-foreground h-5 text-sm">
				{chops > 0 && `Chops: ${chops}`}
			</p>
		</div>
	);
}

function Burst() {
	return (
		<div
			className="pointer-events-none absolute top-[40%] left-1/2 motion-reduce:hidden"
			aria-hidden="true"
		>
			{Array.from({ length: 12 }, (_, index) => {
				const angle = (index / 12) * Math.PI * 2;
				const distance = 170 + (index % 3) * 50;
				return (
					<span
						key={angle}
						className="absolute text-3xl"
						style={
							{
								animation: "banana-burst 0.8s ease-out forwards",
								"--dx": `${Math.round(Math.cos(angle) * distance)}px`,
								"--dy": `${Math.round(Math.sin(angle) * distance)}px`,
								"--spin": `${index % 2 ? 360 : -360}deg`,
							} as CSSProperties
						}
					>
						🍌
					</span>
				);
			})}
		</div>
	);
}

function Marquee() {
	return (
		<div className="banana-motion bg-foreground text-background relative -mx-4 -rotate-1 overflow-hidden py-4">
			<div
				className="font-silly flex w-max text-2xl whitespace-nowrap"
				style={{ animation: "banana-marquee 40s linear infinite" }}
			>
				{[0, 1, 2, 3].map((copy) => (
					<ul key={copy} className="flex" aria-hidden={copy > 0}>
						{MARQUEE.map((item) => (
							<li key={item} className="px-5">
								{item} <span className="pl-8">🍌</span>
							</li>
						))}
					</ul>
				))}
			</div>
		</div>
	);
}
