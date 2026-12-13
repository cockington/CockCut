import { SITE_URL } from "@/site/brand";
import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
	return ["", "/projects", "/privacy", "/terms"].map((path) => ({
		url: `${SITE_URL}${path}`,
		lastModified: new Date(),
	}));
}
