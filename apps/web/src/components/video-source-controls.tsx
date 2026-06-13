import { Label } from "@my-all-friends/ui/components/label";

interface Source {
	quality: string;
	url: string;
}
interface Line {
	id: string;
	label: string;
}

/**
 * 清晰度 / 线路切换（本期占位）。
 * 简化存储下 sources/lines 各只有一项，切换不改变实际源；
 * 预留 onChange 与多项数据结构，后续接入转码/CDN 时无需改前端契约。
 */
export default function VideoSourceControls({
	sources,
	lines,
	quality,
	line,
	onQualityChange,
	onLineChange,
}: {
	sources: Source[];
	lines: Line[];
	quality: string;
	line: string;
	onQualityChange: (q: string) => void;
	onLineChange: (l: string) => void;
}) {
	return (
		<div className="flex gap-4">
			<div className="flex items-center gap-2">
				<Label htmlFor="quality-select">清晰度</Label>
				<select
					className="rounded-md border bg-transparent p-1 text-sm"
					id="quality-select"
					onChange={(e) => onQualityChange(e.target.value)}
					value={quality}
				>
					{sources.map((s) => (
						<option key={s.quality} value={s.quality}>
							{s.quality}
						</option>
					))}
				</select>
			</div>
			<div className="flex items-center gap-2">
				<Label htmlFor="line-select">线路</Label>
				<select
					className="rounded-md border bg-transparent p-1 text-sm"
					id="line-select"
					onChange={(e) => onLineChange(e.target.value)}
					value={line}
				>
					{lines.map((l) => (
						<option key={l.id} value={l.id}>
							{l.label}
						</option>
					))}
				</select>
			</div>
		</div>
	);
}
