import { useQuery } from "@tanstack/react-query";

import { useRequireAuth } from "@/lib/use-require-auth";
import { trpc } from "@/utils/trpc";

export default function Dashboard() {
	const { session, isPending } = useRequireAuth();

	const privateData = useQuery(trpc.privateData.queryOptions());

	if (isPending || !session) {
		return <div>Loading...</div>;
	}

	return (
		<div>
			<h1>Dashboard</h1>
			<p>Welcome {session.user.name}</p>
			<p>API: {privateData.data?.message}</p>
		</div>
	);
}
