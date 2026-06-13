import { env } from "@my-all-friends/env/web";

async function upload(path: string, file: File): Promise<string> {
	const formData = new FormData();
	formData.append("file", file);
	const res = await fetch(`${env.VITE_SERVER_URL}${path}`, {
		method: "POST",
		body: formData,
		credentials: "include",
	});
	const data = (await res.json()) as { url?: string; error?: string };
	if (!(res.ok && data.url)) {
		throw new Error(data.error ?? "上传失败");
	}
	return data.url;
}

export const uploadImage = (file: File): Promise<string> =>
	upload("/upload-image", file);
