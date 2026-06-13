import { Button } from "@my-all-friends/ui/components/button";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useParams } from "react-router";
import { toast } from "sonner";

import { useRequireAuth } from "@/lib/use-require-auth";
import { trpc } from "@/utils/trpc";

export default function PostDetail() {
	const { session, isPending } = useRequireAuth();
	const { id } = useParams();

	const postQuery = useQuery({
		...trpc.sharing.get.queryOptions({ id: id ?? "" }),
		enabled: !!session && !!id,
	});

	const sharePost = useMutation(
		trpc.sharing.share.mutationOptions({
			onSuccess: async ({ url, awarded }) => {
				try {
					await navigator.clipboard.writeText(url);
					toast.success(
						awarded ? "分享链接已复制，分享积分 +5" : "分享链接已复制"
					);
				} catch {
					toast.success(awarded ? "已分享，积分 +5" : "已分享");
				}
			},
			onError: (error) => toast.error(error.message),
		})
	);

	if (isPending || !session) {
		return <div>Loading...</div>;
	}
	if (postQuery.isLoading) {
		return <div className="p-6">加载中...</div>;
	}

	const data = postQuery.data;
	if (!data) {
		return <div className="p-6">心得不存在。</div>;
	}

	return (
		<div className="mx-auto mt-10 w-full max-w-2xl p-6">
			<div className="mb-4 flex items-center justify-between">
				<h1 className="font-bold text-2xl">{data.title}</h1>
				{id && (
					<Button
						disabled={sharePost.isPending}
						onClick={() => sharePost.mutate({ postId: id })}
						variant="outline"
					>
						分享
					</Button>
				)}
			</div>
			<p className="mb-2 text-muted-foreground text-xs">{data.authorName}</p>
			{data.imageUrl && (
				<img
					alt={data.title}
					className="mb-4 w-full rounded-lg object-cover"
					height={360}
					src={data.imageUrl}
					width={640}
				/>
			)}
			<p className="whitespace-pre-line text-sm">{data.content}</p>
		</div>
	);
}
