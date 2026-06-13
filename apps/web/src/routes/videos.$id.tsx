import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useParams } from "react-router";

import VideoComments from "@/components/video-comments";
import VideoSourceControls from "@/components/video-source-controls";
import VideoSummary from "@/components/video-summary";
import { useRequireAuth } from "@/lib/use-require-auth";
import { trpc } from "@/utils/trpc";

export default function VideoDetail() {
	const { session, isPending } = useRequireAuth();
	const { id } = useParams();

	const videoQuery = useQuery({
		...trpc.video.getVideo.queryOptions({ id: id ?? "" }),
		enabled: !!session && !!id,
	});

	const [quality, setQuality] = useState("auto");
	const [line, setLine] = useState("default");

	if (isPending || !session) {
		return <div>Loading...</div>;
	}

	if (videoQuery.isLoading) {
		return <div className="p-6">加载中...</div>;
	}

	const data = videoQuery.data;
	if (!data) {
		return <div className="p-6">视频不存在或无权访问。</div>;
	}

	const activeSource =
		data.sources.find((s) => s.quality === quality) ?? data.sources[0];

	return (
		<div className="mx-auto mt-10 w-full max-w-3xl p-6">
			<h1 className="mb-4 font-bold text-2xl">{data.title}</h1>
			{/* biome-ignore lint/a11y/useMediaCaption: 用户上传视频暂无字幕轨，后续由 ASR 生成 */}
			<video
				className="w-full rounded-lg bg-black"
				controls
				crossOrigin="use-credentials"
				src={activeSource?.url}
			>
				您的浏览器不支持视频播放。
			</video>

			<div className="mt-3">
				<VideoSourceControls
					line={line}
					lines={data.lines}
					onLineChange={setLine}
					onQualityChange={setQuality}
					quality={quality}
					sources={data.sources}
				/>
			</div>

			{data.description && <p className="mt-4 text-sm">{data.description}</p>}
			<p className="mt-2 text-muted-foreground text-xs">{data.authorName}</p>

			{id && <VideoSummary videoId={id} />}
			{id && <VideoComments videoId={id} />}
		</div>
	);
}
