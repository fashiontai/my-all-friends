import { env } from "@my-all-friends/env/web";
import { Button } from "@my-all-friends/ui/components/button";
import { Input } from "@my-all-friends/ui/components/input";
import { Label } from "@my-all-friends/ui/components/label";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { useRequireAuth } from "@/lib/use-require-auth";
import { trpc } from "@/utils/trpc";

async function uploadImage(file: File): Promise<string> {
	const formData = new FormData();
	formData.append("file", file);
	const res = await fetch(`${env.VITE_SERVER_URL}/upload-image`, {
		method: "POST",
		body: formData,
		credentials: "include",
	});
	const data = (await res.json()) as { url?: string; error?: string };
	if (!(res.ok && data.url)) {
		throw new Error(data.error ?? "头像上传失败");
	}
	return data.url;
}

export default function Profile() {
	const { session, isPending } = useRequireAuth();
	const queryClient = useQueryClient();

	const meQuery = useQuery({
		...trpc.profile.me.queryOptions(),
		enabled: !!session,
	});

	const [name, setName] = useState("");
	const [image, setImage] = useState<string | undefined>(undefined);

	useEffect(() => {
		if (meQuery.data) {
			setName(meQuery.data.name);
			setImage(meQuery.data.image ?? undefined);
		}
	}, [meQuery.data]);

	const updateProfile = useMutation(
		trpc.profile.update.mutationOptions({
			onSuccess: () => {
				toast.success("资料已更新");
				queryClient.invalidateQueries({ queryKey: trpc.profile.me.queryKey() });
			},
			onError: (error) => toast.error(error.message),
		})
	);

	if (isPending || !session) {
		return <div>Loading...</div>;
	}

	const me = meQuery.data;

	const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (!file) {
			return;
		}
		try {
			const url = await uploadImage(file);
			setImage(url);
			toast.success("头像已上传，记得保存");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "上传失败");
		}
	};

	return (
		<div className="mx-auto mt-10 w-full max-w-md p-6">
			<h1 className="mb-6 font-bold text-3xl">个人信息</h1>

			{me && (
				<div className="mb-6 flex items-center gap-4 rounded-lg border p-4">
					{image ? (
						<img
							alt="头像"
							className="h-16 w-16 rounded-full object-cover"
							height={64}
							src={image}
							width={64}
						/>
					) : (
						<div className="h-16 w-16 rounded-full bg-muted" />
					)}
					<div>
						<p className="font-semibold">{me.name}</p>
						<p className="text-muted-foreground text-sm">
							积分 {me.points} · 活跃度 {me.level}
						</p>
					</div>
				</div>
			)}

			<form
				className="space-y-4"
				onSubmit={(e) => {
					e.preventDefault();
					updateProfile.mutate({ name, image });
				}}
			>
				<div className="space-y-2">
					<Label htmlFor="avatar">头像</Label>
					<Input
						accept="image/*"
						id="avatar"
						onChange={handleAvatarChange}
						type="file"
					/>
				</div>

				<div className="space-y-2">
					<Label htmlFor="name">昵称</Label>
					<Input
						id="name"
						onChange={(e) => setName(e.target.value)}
						value={name}
					/>
				</div>

				<Button
					className="w-full"
					disabled={updateProfile.isPending}
					type="submit"
				>
					{updateProfile.isPending ? "保存中..." : "保存"}
				</Button>
			</form>
		</div>
	);
}
