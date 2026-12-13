import Image from "next/image";
import Link from "next/link";
import { DEFAULT_LOGO_URL } from "@/site/brand";
import { SOCIAL_LINKS } from "@/site/social";

const LINKS = [
	{ label: "Our website", href: SOCIAL_LINKS.website },
	{ label: "GitHub", href: SOCIAL_LINKS.github },
	{ label: "Privacy", href: "/privacy" },
	{ label: "Terms", href: "/terms" },
	{ label: "Licence", href: "/license.txt" },
];

export function Footer() {
	return (
		<footer className="bg-background border-foreground relative border-t-4">
			<div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-6 py-8 md:flex-row">
				<div className="flex items-center gap-3">
					<Image src={DEFAULT_LOGO_URL} alt="" width={48} height={48} />
					<div>
						<p className="font-silly text-xl">cockcut</p>
						<p className="text-muted-foreground text-sm">
							© {new Date().getFullYear()} All bananas reserved.
						</p>
					</div>
				</div>
				<nav className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm font-medium">
					{LINKS.map((link) => (
						<Link
							key={link.href}
							href={link.href}
							className="hover:underline"
							prefetch={false}
						>
							{link.label}
						</Link>
					))}
				</nav>
			</div>
		</footer>
	);
}
