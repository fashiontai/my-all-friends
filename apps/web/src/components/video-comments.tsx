import { Button } from "@my-all-friends/ui/components/button";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { trpc } from "@/utils/trpc";

function CommentForm({
	placeholder,
	pending,
	onSubmit,
}: {
	placeholder: string;
	pending: boolean;
	onSubmit: (content: string) => void;
}) {
	const [value, setValue] = useState("");
	return (
		<form
			className="flex gap-2"
			onSubmit={(e) => {
				e.preventDefault();
				if (value.trim().length === 0) {
					return;
				}
				onSubmit(value.trim());
				setValue("");
			}}
		>
			<input
				className="flex-1 rounded-md border bg-transparent p-2 text-sm"
				onChange={(e) => setValue(e.target.value)}
				placeholder={placeholder}
				value={value}
			/>
			<Button disabled={pending} type="submit">
				发送
			</Button>
		</form>
	);
}

export default function VideoComments({ videoId }: { videoId: string }) {
	const queryClient = useQueryClient();
	const [replyTo, setReplyTo] = useState<string | null>(null);

	const commentsQuery = useQuery(trpc.comment.list.queryOptions({ videoId }));

	const createComment = useMutation(
		trpc.comment.create.mutationOptions({
			onSuccess: () => {
				setReplyTo(null);
				queryClient.invalidateQueries({
					queryKey: trpc.comment.list.queryKey({ videoId }),
				});
			},
			onError: (error) => toast.error(error.message),
		})
	);

	const items = commentsQuery.data?.items ?? [];
	const topLevel = items.filter((c) => !c.parentId);
	const repliesOf = (parentId: string) =>
		items.filter((c) => c.parentId === parentId);

	return (
		<section className="mt-8">
			<h2 className="mb-3 font-semibold text-lg">评论</h2>

			<CommentForm
				onSubmit={(content) => createComment.mutate({ videoId, content })}
				pending={createComment.isPending}
				placeholder="写下你的评论..."
			/>

			<ul className="mt-4 space-y-4">
				{topLevel.map((c) => (
					<li className="rounded-md border p-3" key={c.id}>
						<p className="font-medium text-sm">{c.authorName}</p>
						<p className="text-sm">{c.content}</p>
						<Button
							className="mt-1 h-auto p-0 text-xs"
							onClick={() => setReplyTo(replyTo === c.id ? null : c.id)}
							variant="link"
						>
							回复
						</Button>

						<ul className="mt-2 space-y-2 border-l pl-4">
							{repliesOf(c.id).map((r) => (
								<li key={r.id}>
									<p className="font-medium text-sm">{r.authorName}</p>
									<p className="text-sm">{r.content}</p>
								</li>
							))}
						</ul>

						{replyTo === c.id && (
							<div className="mt-2">
								<CommentForm
									onSubmit={(content) =>
										createComment.mutate({ videoId, content, parentId: c.id })
									}
									pending={createComment.isPending}
									placeholder={`回复 ${c.authorName}...`}
								/>
							</div>
						)}
					</li>
				))}
			</ul>
		</section>
	);
}
