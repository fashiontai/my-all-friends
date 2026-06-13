import { env } from "@my-all-friends/env/web";
import { Button } from "@my-all-friends/ui/components/button";
import { Checkbox } from "@my-all-friends/ui/components/checkbox";
import { Input } from "@my-all-friends/ui/components/input";
import { Label } from "@my-all-friends/ui/components/label";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import { useRequireAuth } from "@/lib/use-require-auth";
import { trpc } from "@/utils/trpc";

type Visibility = "public" | "restricted" | "private";

const VISIBILITY_OPTIONS: { value: Visibility; label: string }[] = [
	{ value: "public", label: "全部可见" },
	{ value: "restricted", label: "指定人可见" },
	{ value: "private", label: "仅自己可见" },
];

async function uploadVideoFile(
	file: File
): Promise<{ filePath: string; url: string }> {
	const formData = new FormData();
	formData.append("file", file);
	const res = await fetch(`${env.VITE_SERVER_URL}/upload`, {
		method: "POST",
		body: formData,
		credentials: "include",
	});
	const data = (await res.json()) as {
		filePath?: string;
		url?: string;
		error?: string;
	};
	if (!(res.ok && data.filePath)) {
		throw new Error(data.error ?? "上传失败");
	}
	return { filePath: data.filePath, url: data.url ?? "" };
}

export default function NewVideo() {
	const { session, isPending } = useRequireAuth();
	const navigate = useNavigate();

	const [title, setTitle] = useState("");
	const [description, setDescription] = useState("");
	const [visibility, setVisibility] = useState<Visibility>("private");
	const [filePath, setFilePath] = useState<string | null>(null);
	const [uploading, setUploading] = useState(false);
	const [keyword, setKeyword] = useState("");
	const [viewerIds, setViewerIds] = useState<string[]>([]);

	const searchResult = useQuery({
		...trpc.video.searchUsers.queryOptions({ keyword }),
		enabled: visibility === "restricted" && keyword.trim().length > 0,
	});

	const createVideo = useMutation(
		trpc.video.createVideo.mutationOptions({
			onSuccess: ({ id }) => {
				toast.success("视频已发布");
				navigate(`/videos/${id}`);
			},
			onError: (error) => toast.error(error.message),
		})
	);

	if (isPending || !session) {
		return <div>Loading...</div>;
	}

	const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (!file) {
			return;
		}
		setUploading(true);
		try {
			const saved = await uploadVideoFile(file);
			setFilePath(saved.filePath);
			toast.success("文件上传成功");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "上传失败");
		} finally {
			setUploading(false);
		}
	};

	const toggleViewer = (id: string) => {
		setViewerIds((prev) =>
			prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]
		);
	};

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();
		if (!filePath) {
			toast.error("请先上传视频文件");
			return;
		}
		if (title.trim().length === 0) {
			toast.error("请填写标题");
			return;
		}
		createVideo.mutate({
			title,
			description: description || undefined,
			filePath,
			visibility,
			viewerUserIds: visibility === "restricted" ? viewerIds : undefined,
		});
	};

	return (
		<div className="mx-auto mt-10 w-full max-w-xl p-6">
			<h1 className="mb-6 font-bold text-3xl">上传视频</h1>
			<form className="space-y-5" onSubmit={handleSubmit}>
				<div className="space-y-2">
					<Label htmlFor="file">视频文件</Label>
					<Input
						accept="video/*"
						id="file"
						onChange={handleFileChange}
						type="file"
					/>
					{uploading && (
						<p className="text-muted-foreground text-sm">上传中...</p>
					)}
					{filePath && <p className="text-green-600 text-sm">已上传 ✓</p>}
				</div>

				<div className="space-y-2">
					<Label htmlFor="title">标题</Label>
					<Input
						id="title"
						onChange={(e) => setTitle(e.target.value)}
						value={title}
					/>
				</div>

				<div className="space-y-2">
					<Label htmlFor="description">描述</Label>
					<textarea
						className="min-h-24 w-full rounded-md border bg-transparent p-2 text-sm"
						id="description"
						onChange={(e) => setDescription(e.target.value)}
						value={description}
					/>
				</div>

				<fieldset className="space-y-2">
					<legend className="font-medium text-sm">可见范围</legend>
					{VISIBILITY_OPTIONS.map((opt) => (
						<label className="flex items-center gap-2 text-sm" key={opt.value}>
							<input
								checked={visibility === opt.value}
								name="visibility"
								onChange={() => setVisibility(opt.value)}
								type="radio"
								value={opt.value}
							/>
							{opt.label}
						</label>
					))}
				</fieldset>

				{visibility === "restricted" && (
					<div className="space-y-2 rounded-md border p-3">
						<Label htmlFor="viewer-search">添加可见用户</Label>
						<Input
							id="viewer-search"
							onChange={(e) => setKeyword(e.target.value)}
							placeholder="按昵称搜索"
							value={keyword}
						/>
						<ul className="space-y-1">
							{searchResult.data?.users.map((u) => (
								<li className="flex items-center gap-2 text-sm" key={u.id}>
									<Checkbox
										checked={viewerIds.includes(u.id)}
										id={`viewer-${u.id}`}
										onCheckedChange={() => toggleViewer(u.id)}
									/>
									<Label htmlFor={`viewer-${u.id}`}>{u.name}</Label>
								</li>
							))}
						</ul>
						{viewerIds.length > 0 && (
							<p className="text-muted-foreground text-xs">
								已选 {viewerIds.length} 人
							</p>
						)}
					</div>
				)}

				<Button
					className="w-full"
					disabled={createVideo.isPending || uploading}
					type="submit"
				>
					{createVideo.isPending ? "发布中..." : "发布"}
				</Button>
			</form>
		</div>
	);
}
