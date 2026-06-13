import { Button } from "@my-all-friends/ui/components/button";
import { Input } from "@my-all-friends/ui/components/input";
import { Label } from "@my-all-friends/ui/components/label";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import z from "zod";

import { authClient } from "@/lib/auth-client";

const COUNTDOWN_SECONDS = 60;
const MIN_PASSWORD_LENGTH = 8;
const phoneSchema = z.string().regex(/^1[3-9]\d{9}$/, "请输入有效的手机号");

export default function ForgotPassword() {
	const navigate = useNavigate();
	const [phone, setPhone] = useState("");
	const [otp, setOtp] = useState("");
	const [newPassword, setNewPassword] = useState("");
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
		const { error } = await authClient.phoneNumber.requestPasswordReset({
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
		if (otp.length === 0) {
			toast.error("请输入验证码");
			return;
		}
		if (newPassword.length < MIN_PASSWORD_LENGTH) {
			toast.error(`新密码至少 ${MIN_PASSWORD_LENGTH} 位`);
			return;
		}
		setSubmitting(true);
		const { error } = await authClient.phoneNumber.resetPassword({
			otp,
			phoneNumber: phone,
			newPassword,
		});
		setSubmitting(false);
		if (error) {
			toast.error(error.message ?? "重置失败，请检查验证码");
			return;
		}
		toast.success("密码已重置，请重新登录");
		navigate("/login");
	};

	return (
		<div className="mx-auto mt-10 w-full max-w-md p-6">
			<h1 className="mb-6 text-center font-bold text-3xl">找回密码</h1>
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
					<Label htmlFor="otp">验证码</Label>
					<div className="flex gap-2">
						<Input
							id="otp"
							inputMode="numeric"
							name="otp"
							onChange={(e) => setOtp(e.target.value)}
							value={otp}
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

				<div className="space-y-2">
					<Label htmlFor="newPassword">新密码</Label>
					<Input
						id="newPassword"
						name="newPassword"
						onChange={(e) => setNewPassword(e.target.value)}
						type="password"
						value={newPassword}
					/>
				</div>

				<Button className="w-full" disabled={submitting} type="submit">
					{submitting ? "提交中..." : "重置密码"}
				</Button>
			</form>
		</div>
	);
}
