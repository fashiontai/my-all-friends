import { Button } from "@my-all-friends/ui/components/button";
import { useState } from "react";
import { Link } from "react-router";

import PhoneSignInForm from "@/components/phone-sign-in-form";
import SignInForm from "@/components/sign-in-form";
import SignUpForm from "@/components/sign-up-form";

type AuthTab = "sign-in" | "phone" | "sign-up";

const TABS: { key: AuthTab; label: string }[] = [
	{ key: "sign-in", label: "邮箱登录" },
	{ key: "phone", label: "手机号" },
	{ key: "sign-up", label: "注册" },
];

export default function Login() {
	const [tab, setTab] = useState<AuthTab>("sign-in");

	return (
		<div className="mx-auto mt-10 w-full max-w-md p-6">
			<div
				aria-label="登录或注册"
				className="grid grid-cols-3 gap-2 rounded-lg bg-muted p-1"
				role="tablist"
			>
				{TABS.map(({ key, label }) => (
					<Button
						aria-selected={tab === key}
						key={key}
						onClick={() => setTab(key)}
						role="tab"
						type="button"
						variant={tab === key ? "default" : "ghost"}
					>
						{label}
					</Button>
				))}
			</div>

			{tab === "sign-in" && (
				<SignInForm onSwitchToSignUp={() => setTab("sign-up")} />
			)}
			{tab === "phone" && <PhoneSignInForm />}
			{tab === "sign-up" && (
				<SignUpForm onSwitchToSignIn={() => setTab("sign-in")} />
			)}

			<div className="mt-4 text-center">
				<Link
					className="text-indigo-600 text-sm hover:text-indigo-800"
					to="/forgot-password"
				>
					忘记密码？
				</Link>
			</div>
		</div>
	);
}
