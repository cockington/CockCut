import Image from "next/image";
import Link from "next/link";
import { DEFAULT_LOGO_URL } from "@/site/brand";
import { SOCIAL_LINKS } from "@/site/social";
import { ThemeToggle } from "./theme-toggle";
import { Button } from "./ui/button";

export function Header() {
	return (
		<header className="bg-background border-foreground sticky top-0 z-20 flex h-[4.5rem] items-center justify-between border-b-4 px-4 md:px-6">
			<Link href="/" className="flex items-center gap-2">
				<Image src={DEFAULT_LOGO_URL} alt="" width={48} height={48} />
				<span className="font-silly text-2xl">cockcut</span>
			</Link>
			<nav className="flex items-center gap-2 md:gap-4">
				<Link
					href={SOCIAL_LINKS.website}
					className="text-sm font-medium hover:underline max-sm:hidden"
				>
					Our website
				</Link>
				<Button asChild className="font-silly rounded-full px-5 text-base">
					<Link href="/projects">Projects</Link>
				</Button>
				<ThemeToggle />
			</nav>
		</header>
	);
}
