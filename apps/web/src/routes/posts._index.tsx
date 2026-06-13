import { Button } from "@my-all-friends/ui/components/button";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "react-router";

import { useRequireAuth } from "@/lib/use-require-auth";
import { trpc } from "@/utils/trpc";

const PAGE_SIZE = 12;

export default function PostsIndex() {
	const { session, isPending } = useRequireAuth();

	const query = useInfiniteQuery({
		...trpc.sharing.list.infiniteQueryOptions(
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
		<div className="mx-auto mt-10 w-full max-w-2xl p-6">
			<div className="mb-6 flex items-center justify-between">
				<h1 className="font-bold text-3xl">心得分享</h1>
				<Link to="/posts/new">
					<Button>发布心得</Button>
				</Link>
			</div>

			{items.length === 0 && !query.isLoading && (
				<p className="text-muted-foreground">还没有心得，来发布第一篇吧。</p>
			)}

			<ul className="space-y-4">
				{items.map((item) => (
					<li className="rounded-lg border p-4" key={item.id}>
						<Link to={`/posts/${item.id}`}>
							<h2 className="font-semibold">{item.title}</h2>
							<p className="mt-1 line-clamp-2 text-muted-foreground text-sm">
								{item.content}
							</p>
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
