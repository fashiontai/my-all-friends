import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { extname, join } from "node:path";

import { env } from "@my-all-friends/env/server";

const MAX_VIDEO_BYTES = 200 * 1024 * 1024; // 200MB
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB
const EXT_SANITIZE = /[^.0-9a-z]/gi;
const MAX_EXT_LENGTH = 10;

export interface SavedFile {
	filePath: string;
	url: string;
}

interface SaveOptions {
	maxBytes: number;
	/** 允许的 MIME 前缀，如 "video/"、"image/" */
	mimePrefix: string;
	/** 子目录（videos / images），隔离不同用途的文件 */
	subdir: string;
}

async function saveFile(file: File, opts: SaveOptions): Promise<SavedFile> {
	if (!file.type.startsWith(opts.mimePrefix)) {
		throw new Error(`不支持的文件类型：${file.type || "未知"}`);
	}
	if (file.size > opts.maxBytes) {
		throw new Error("文件超过大小上限");
	}
	const dir = join(env.UPLOAD_DIR, opts.subdir);
	await mkdir(dir, { recursive: true });

	// 重命名为随机文件名，仅保留经清洗的扩展名，避免路径穿越
	const ext = extname(file.name)
		.replace(EXT_SANITIZE, "")
		.slice(0, MAX_EXT_LENGTH);
	const name = `${randomUUID()}${ext}`;
	const relativePath = `${opts.subdir}/${name}`;
	await writeFile(join(dir, name), Buffer.from(await file.arrayBuffer()));

	return {
		filePath: relativePath,
		url: `${env.BETTER_AUTH_URL}/uploads/${relativePath}`,
	};
}

export function saveVideoFile(file: File): Promise<SavedFile> {
	return saveFile(file, {
		subdir: "videos",
		mimePrefix: "video/",
		maxBytes: MAX_VIDEO_BYTES,
	});
}

export function saveImageFile(file: File): Promise<SavedFile> {
	return saveFile(file, {
		subdir: "images",
		mimePrefix: "image/",
		maxBytes: MAX_IMAGE_BYTES,
	});
}
