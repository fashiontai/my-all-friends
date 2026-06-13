import { Button } from "@my-all-friends/ui/components/button";
import { Input } from "@my-all-friends/ui/components/input";
import { Label } from "@my-all-friends/ui/components/label";
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { toast } from "sonner";
import z from "zod";

import { authClient } from "@/lib/auth-client";
import { safeRedirect } from "@/utils/safe-redirect";

const COUNTDOWN_SECONDS = 60;
const phoneSchema = z.string().regex(/^1[3-9]\d{9}$/, "请输入有效的手机号");

export default function PhoneSignInForm() {
	const navigate = useNavigate();
	const [searchParams] = useSearchParams();
	const redirectTo = safeRedirect(searchParams.get("from"));

	const [phone, setPhone] = useState("");
	const [code, setCode] = useState("");
	const [countdown, setCountdown] = useState(0);
	const [sending, setSending] = useState(false);
	const [submitting, setSubmitting] = useState(false);

	useEffect(() => {
		if (countdown <= 0) {
			return;
		}
		const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
		return () => clearTimeout(timer);
	}, [countdown]);

	const handleSendOtp = async () => {
		const parsed = phoneSchema.safeParse(phone);
		if (!parsed.success) {
			toast.error(parsed.error.issues[0]?.message ?? "手机号无效");
			return;
		}
		setSending(true);
		const { error } = await authClient.phoneNumber.sendOtp({
			phoneNumber: phone,
		});
		setSending(false);
		if (error) {
			toast.error(error.message ?? "验证码发送失败");
			return;
		}
		setCountdown(COUNTDOWN_SECONDS);
		toast.success("验证码已发送");
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!phoneSchema.safeParse(phone).success) {
			toast.error("请输入有效的手机号");
			return;
		}
		if (code.length === 0) {
			toast.error("请输入验证码");
			return;
		}
		setSubmitting(true);
		const { error } = await authClient.phoneNumber.verify({
			phoneNumber: phone,
			code,
		});
		setSubmitting(false);
		if (error) {
			toast.error(error.message ?? "验证码错误或已过期");
			return;
		}
		navigate(redirectTo);
		toast.success("登录成功");
	};

	return (
		<div className="mt-6">
			<h1 className="mb-6 text-center font-bold text-3xl">手机号登录</h1>
			<form className="space-y-4" onSubmit={handleSubmit}>
				<div className="space-y-2">
					<Label htmlFor="phone">手机号</Label>
					<Input
						id="phone"
						inputMode="numeric"
						name="phone"
						onChange={(e) => setPhone(e.target.value)}
						type="tel"
						value={phone}
					/>
				</div>

				<div className="space-y-2">
					<Label htmlFor="code">验证码</Label>
					<div className="flex gap-2">
						<Input
							id="code"
							inputMode="numeric"
							name="code"
							onChange={(e) => setCode(e.target.value)}
							value={code}
						/>
						<Button
							disabled={sending || countdown > 0}
							onClick={handleSendOtp}
							type="button"
							variant="outline"
						>
							{countdown > 0 ? `${countdown}s` : "发送验证码"}
						</Button>
					</div>
				</div>

				<Button className="w-full" disabled={submitting} type="submit">
					{submitting ? "登录中..." : "登录"}
				</Button>
			</form>
		</div>
	);
}
