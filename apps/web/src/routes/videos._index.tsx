import { Button } from "@my-all-friends/ui/components/button";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "react-router";

import { useRequireAuth } from "@/lib/use-require-auth";
import { trpc } from "@/utils/trpc";

const PAGE_SIZE = 12;

export default function VideosIndex() {
	const { session, isPending } = useRequireAuth();

	const query = useInfiniteQuery({
		...trpc.video.listVideos.infiniteQueryOptions(
			{ limit: PAGE_SIZE },
			{ getNextPageParam: (lastPage) => lastPage.nextCursor }
		),
		enabled: !!session,
	});

	if (isPending || !session) {
		return <div>Loading...</div>;
	}

	const items = query.data?.pages.flatMap((page) => page.items) ?? [];

	return (
		<div className="mx-auto mt-10 w-full max-w-4xl p-6">
			<div className="mb-6 flex items-center justify-between">
				<h1 className="font-bold text-3xl">视频</h1>
				<Link to="/videos/new">
					<Button>上传视频</Button>
				</Link>
			</div>

			{items.length === 0 && !query.isLoading && (
				<p className="text-muted-foreground">还没有视频，去上传第一个吧。</p>
			)}

			<ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
				{items.map((item) => (
					<li className="rounded-lg border p-4" key={item.id}>
						<Link className="block" to={`/videos/${item.id}`}>
							<h2 className="truncate font-semibold">{item.title}</h2>
							{item.description && (
								<p className="mt-1 line-clamp-2 text-muted-foreground text-sm">
									{item.description}
								</p>
							)}
							<p className="mt-2 text-muted-foreground text-xs">
								{item.authorName}
							</p>
						</Link>
					</li>
				))}
			</ul>

			{query.hasNextPage && (
				<div className="mt-6 text-center">
					<Button
						disabled={query.isFetchingNextPage}
						onClick={() => query.fetchNextPage()}
						variant="outline"
					>
						{query.isFetchingNextPage ? "加载中..." : "加载更多"}
					</Button>
				</div>
			)}
		</div>
	);
}
