import type { Metadata } from "next";
import { SITE_INFO, SITE_URL } from "@/site/brand";

export const baseMetaData: Metadata = {
	metadataBase: new URL(SITE_URL),
	title: SITE_INFO.title,
	description: SITE_INFO.description,
	openGraph: {
		title: SITE_INFO.title,
		description: SITE_INFO.description,
		url: SITE_URL,
		siteName: SITE_INFO.title,
		locale: "en_US",
		type: "website",
		images: [
			{
				url: SITE_INFO.openGraphImage,
				width: 1200,
				height: 630,
				alt: "cockcut",
			},
		],
	},
	twitter: {
		card: "summary_large_image",
		title: SITE_INFO.title,
		description: SITE_INFO.description,
		images: [SITE_INFO.twitterImage],
	},
	pinterest: {
		richPin: false,
	},
	robots: {
		index: true,
		follow: true,
	},
	icons: {
		icon: [
			{ url: "/favicon.ico?v=banana" },
			{
				url: "/icons/favicon-16x16.png?v=banana",
				sizes: "16x16",
				type: "image/png",
			},
			{
				url: "/icons/favicon-32x32.png?v=banana",
				sizes: "32x32",
				type: "image/png",
			},
			{
				url: "/icons/favicon-96x96.png?v=banana",
				sizes: "96x96",
				type: "image/png",
			},
		],
		apple: [
			{
				url: "/icons/apple-icon-57x57.png?v=banana",
				sizes: "57x57",
				type: "image/png",
			},
			{
				url: "/icons/apple-icon-60x60.png?v=banana",
				sizes: "60x60",
				type: "image/png",
			},
			{
				url: "/icons/apple-icon-72x72.png?v=banana",
				sizes: "72x72",
				type: "image/png",
			},
			{
				url: "/icons/apple-icon-76x76.png?v=banana",
				sizes: "76x76",
				type: "image/png",
			},
			{
				url: "/icons/apple-icon-114x114.png?v=banana",
				sizes: "114x114",
				type: "image/png",
			},
			{
				url: "/icons/apple-icon-120x120.png?v=banana",
				sizes: "120x120",
				type: "image/png",
			},
			{
				url: "/icons/apple-icon-144x144.png?v=banana",
				sizes: "144x144",
				type: "image/png",
			},
			{
				url: "/icons/apple-icon-152x152.png?v=banana",
				sizes: "152x152",
				type: "image/png",
			},
			{
				url: "/icons/apple-icon-180x180.png?v=banana",
				sizes: "180x180",
				type: "image/png",
			},
		],
		shortcut: ["/favicon.ico?v=banana"],
	},
	appleWebApp: {
		capable: true,
		title: SITE_INFO.title,
	},
	manifest: "/manifest.json?v=banana",
	other: {
		"msapplication-config": "/browserconfig.xml",
	},
};
