import { Editor } from "./editor";

/** Static builds prerender one page; the web server returns it for every id. */
export function generateStaticParams() {
	return process.env.STATIC_EXPORT === "1" ? [{ project_id: "_" }] : [];
}

export default function EditorPage() {
	return <Editor />;
}
