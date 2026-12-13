import type { Metadata } from "next";
import { BasePage } from "@/app/base-page";
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from "@/components/ui/accordion";
import { Separator } from "@/components/ui/separator";
import { SOCIAL_LINKS } from "@/site/social";

export const metadata: Metadata = {
	title: "Privacy Policy - cockcut",
	description:
		"Learn how cockcut handles your data and privacy. Our commitment to protecting your information while you edit videos.",
	openGraph: {
		title: "Privacy Policy - cockcut",
		description:
			"Learn how cockcut handles your data and privacy. Our commitment to protecting your information while you edit videos.",
		type: "website",
	},
};

export default function PrivacyPage() {
	return (
		<BasePage
			title="Privacy policy"
			description="Learn how we handle your data and privacy. Contact us if you have any questions."
		>
			<Accordion type="single" collapsible className="w-full">
				<AccordionItem
					value="quick-summary"
					className="rounded-2xl border px-5"
				>
					<AccordionTrigger className="no-underline!">
						Quick summary
					</AccordionTrigger>
					<AccordionContent>
						<h3 className="mb-3 text-lg font-medium">
							Your content stays on your device unless you connect an AI service.
						</h3>
						<ol className="list-decimal space-y-2 pl-6">
							<li>
								Basic editing happens locally in your browser - we never see
								your files
							</li>
							<li>
								Auto captions run locally in your browser too, unless you choose
								an AI service in the settings
							</li>
							<li>
								cockcut does not currently require an account or login
							</li>
							<li>Project data stays on your device, not our servers</li>
							<li>There are no analytics or trackers</li>
							<li>You can clear local data from your browser at any time</li>
							<li>
								We don&apos;t sell or share your data with anyone (we don&apos;t
								even have it)
							</li>
						</ol>
						<p className="mt-4">
							Questions?{" "}
							<a href={SOCIAL_LINKS.website} className="text-primary-ink underline">
								Visit our website
							</a>
						</p>
					</AccordionContent>
				</AccordionItem>
			</Accordion>

			<section className="flex flex-col gap-3">
				<h2 className="text-2xl font-semibold">How We Handle Your Content</h2>
				<p>
					<strong>
						All editing and processing happens locally on your device.
					</strong>{" "}
					We never upload, store, or have access to your video or audio files.
					Your content remains completely private and under your control.
					Auto captions also run in your browser using an on-device model.
				</p>
				<p>
					You can connect an AI service of your choice, like OpenAI or your own
					server, in Settings &gt; AI. It is off until you do. When you use a
					feature that runs on it, your browser sends that audio, caption text,
					photo or description straight to that service, and its privacy policy
					applies. It doesn&apos;t pass through our server. Your API key is
					saved in your browser and sent only to the service it is for.
				</p>
			</section>

			<section className="flex flex-col gap-3">
				<h2 className="text-2xl font-semibold">Accounts & Authentication</h2>
				<p>
					cockcut does not currently offer user accounts, login, or Google
					sign-in.
				</p>
				<p>
					Because there is no account system today, we do not collect account
					emails, profile information, or OAuth identity data.
				</p>
				<p>
					Your projects are never stored on our servers. All project data,
					including names, thumbnails, and creation dates, is stored locally
					in your browser using IndexedDB.
				</p>
			</section>

			<section className="flex flex-col gap-3">
				<h2 className="text-2xl font-semibold">Analytics</h2>
				<p>
					There are none. Like most websites, our web server keeps a basic
					access log (the page, the time, and technical details of the request).
				</p>
			</section>

			<section className="flex flex-col gap-3">
				<h2 className="text-2xl font-semibold">Local Storage & Cookies</h2>
				<p>We use browser local storage and IndexedDB to:</p>
				<ul className="list-disc space-y-2 pl-6">
					<li>Save your projects locally on your device</li>
					<li>Remember your editor preferences and settings</li>
					<li>Store app state needed for the editor to work between sessions</li>
				</ul>
				<p>
					All data stays on your device and can be cleared at any time through
					your browser settings.
				</p>
			</section>

			<section className="flex flex-col gap-3">
				<h2 className="text-2xl font-semibold">Third-Party Services</h2>
				<p>Your browser contacts these services while you use cockcut:</p>
				<ul className="list-disc space-y-2 pl-6">
					<li>
						<strong>Cloudflare:</strong> delivers this site to you
					</li>
					<li>
						<strong>Google Fonts:</strong> sends the fonts you pick for text
					</li>
					<li>
						<strong>Hugging Face:</strong> sends the speech model when you use
						auto captions
					</li>
					<li>
						<strong>Brandfetch:</strong> sends the app logos shown in the
						preview guides
					</li>
				</ul>
				<p>They see that your browser asked, but never your videos.</p>
				<p>
					If you connect an AI service, your browser also contacts that one, and
					it gets what you use AI on.
				</p>
			</section>

			<section className="flex flex-col gap-3">
				<h2 className="text-2xl font-semibold">Your Rights</h2>
				<p>You have complete control over your data:</p>
				<ul className="list-disc space-y-2 pl-6">
					<li>No account is required to use cockcut today</li>
					<li>Clear local storage to remove all saved projects</li>
					<li>Contact us with any privacy concerns</li>
				</ul>
			</section>

			<section className="flex flex-col gap-3">
				<h2 className="text-2xl font-semibold">Open Source Transparency</h2>
				<p>
					cockcut is completely open source. You can review our code, see
					exactly how we handle data, and even self-host the application if you
					prefer.
				</p>
				<p>
					View our source code on{" "}
					<a
						href={SOCIAL_LINKS.github}
						target="_blank"
						rel="noopener noreferrer"
						className="text-primary-ink hover:underline"
					>
						GitHub
					</a>
					.
				</p>
			</section>

			<section className="flex flex-col gap-3">
				<h2 className="text-2xl font-semibold">Contact Us</h2>
				<p>Questions about this privacy policy or how we handle your data?</p>
				<p>
					Open an issue on our{" "}
					<a
						href={`${SOCIAL_LINKS.github}/issues`}
						target="_blank"
						rel="noopener noreferrer"
						className="text-primary-ink underline"
					>
						GitHub repository
					</a>{" "}
					or visit{" "}
					<a
						href={SOCIAL_LINKS.website}
						target="_blank"
						rel="noopener noreferrer"
						className="text-primary-ink underline"
					>
						our website
					</a>
					.
				</p>
			</section>

			<Separator />

			<p className="text-muted-foreground text-sm">
				Last updated: December 13, 2026
			</p>
		</BasePage>
	);
}
