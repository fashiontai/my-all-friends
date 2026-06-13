import { Button } from "@my-all-friends/ui/components/button";
import { Input } from "@my-all-friends/ui/components/input";
import { Label } from "@my-all-friends/ui/components/label";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import { useRequireAuth } from "@/lib/use-require-auth";
import { trpc } from "@/utils/trpc";
import { uploadImage } from "@/utils/upload";

export default function NewPost() {
	const { session, isPending } = useRequireAuth();
	const navigate = useNavigate();

	const [title, setTitle] = useState("");
	const [content, setContent] = useState("");
	const [imageUrl, setImageUrl] = useState<string | undefined>(undefined);

	const createPost = useMutation(
		trpc.sharing.create.mutationOptions({
			onSuccess: ({ id }) => {
				toast.success("已发布");
				navigate(id ? `/posts/${id}` : "/posts");
			},
			onError: (error) => toast.error(error.message),
		})
	);

	if (isPending || !session) {
		return <div>Loading...</div>;
	}

	const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (!file) {
			return;
		}
		try {
			setImageUrl(await uploadImage(file));
			toast.success("图片已上传");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "上传失败");
		}
	};

	return (
		<div className="mx-auto mt-10 w-full max-w-xl p-6">
			<h1 className="mb-6 font-bold text-3xl">发布心得</h1>
			<form
				className="space-y-4"
				onSubmit={(e) => {
					e.preventDefault();
					if (title.trim().length === 0 || content.trim().length === 0) {
						toast.error("请填写标题和内容");
						return;
					}
					createPost.mutate({ title, content, imageUrl });
				}}
			>
				<div className="space-y-2">
					<Label htmlFor="title">标题</Label>
					<Input
						id="title"
						onChange={(e) => setTitle(e.target.value)}
						value={title}
					/>
				</div>

				<div className="space-y-2">
					<Label htmlFor="content">内容</Label>
					<textarea
						className="min-h-40 w-full rounded-md border bg-transparent p-2 text-sm"
						id="content"
						onChange={(e) => setContent(e.target.value)}
						value={content}
					/>
				</div>

				<div className="space-y-2">
					<Label htmlFor="image">配图（可选）</Label>
					<Input
						accept="image/*"
						id="image"
						onChange={handleImageChange}
						type="file"
					/>
					{imageUrl && <p className="text-green-600 text-sm">图片已上传 ✓</p>}
				</div>

				<Button
					className="w-full"
					disabled={createPost.isPending}
					type="submit"
				>
					{createPost.isPending ? "发布中..." : "发布"}
				</Button>
			</form>
		</div>
	);
}
