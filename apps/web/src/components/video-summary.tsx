import { Button } from "@my-all-friends/ui/components/button";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

import { trpc } from "@/utils/trpc";

export default function VideoSummary({ videoId }: { videoId: string }) {
	const summarize = useMutation(
		trpc.video.summarize.mutationOptions({
			onError: (error) => toast.error(error.message),
		})
	);

	return (
		<section className="mt-6 rounded-md border p-4">
			<div className="flex items-center justify-between">
				<h2 className="font-semibold text-lg">AI 总结</h2>
				<Button
					disabled={summarize.isPending}
					onClick={() => summarize.mutate({ videoId })}
					size="sm"
					variant="outline"
				>
					{summarize.isPending ? "生成中..." : "生成总结"}
				</Button>
			</div>

			{summarize.data && (
				<div className="mt-3">
					<p className="whitespace-pre-line text-sm">
						{summarize.data.summary}
					</p>
					{summarize.data.cached && (
						<p className="mt-1 text-muted-foreground text-xs">（来自缓存）</p>
					)}
				</div>
			)}
		</section>
	);
}
