"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Spinner } from "@/components/ui/spinner";

const loginFormSchema = z.object({
	name: z
		.string()
		.min(2, "Name must be at least 2 characters.")
		.max(64, "Name must not exceed 64 characters."),
});

export default function LoginForm() {
	const [isLoading, setIsLoading] = useState(false);
	const searchParams = useSearchParams();
	const callbackUrl = searchParams.get("callbackUrl") ?? "/";

	const form = useForm<z.infer<typeof loginFormSchema>>({
		resolver: zodResolver(loginFormSchema),
		defaultValues: {
			name: "",
		},
	});

	async function onSubmit(data: z.infer<typeof loginFormSchema>) {
		setIsLoading(true);
		await signIn("github", {
			callbackUrl: `${callbackUrl}?name=${encodeURIComponent(data.name)}`,
		});
		// signIn redirects, so we only reach here on error
		setIsLoading(false);
	}

	return (
		<div className="flex flex-col flex-1 items-center justify-center min-h-screen bg-zinc-50 dark:bg-black px-4">
			<div className="w-full max-w-sm flex flex-col gap-8 bg-white dark:bg-zinc-900 border rounded-2xl shadow-sm px-8 py-10">
				{/* Header */}
				<div className="flex flex-col gap-1 text-center">
					<h1 className="text-2xl font-semibold tracking-tight">Employee Sign In</h1>
					<p className="text-sm text-muted-foreground">
						Enter your name, then sign in with GitHub to continue.
					</p>
				</div>

				{/* Form */}
				<form
					id="login-form"
					onSubmit={form.handleSubmit(onSubmit)}
					className="flex flex-col gap-5"
				>
					<Controller
						name="name"
						control={form.control}
						render={({ field, fieldState }) => (
							<Field data-invalid={fieldState.invalid}>
								<FieldLabel htmlFor="input-name">Your Name</FieldLabel>
								<Input
									{...field}
									id="input-name"
									type="text"
									placeholder="e.g. Jordan Smith"
									autoComplete="name"
									autoFocus
								/>
								{fieldState.invalid && (
									<FieldError errors={[fieldState.error]} />
								)}
							</Field>
						)}
					/>

					<Button
						type="submit"
						size="lg"
						className="w-full gap-2"
						disabled={isLoading}
					>
						{isLoading ? (
							<Spinner data-icon="inline-end" />
						) : (
							<svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
								<path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.385-1.335-1.755-1.335-1.755-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 21.795 24 17.295 24 12c0-6.63-5.37-12-12-12z"/>
							</svg>
						)}
						{isLoading ? "Redirecting…" : "Continue with GitHub"}
					</Button>
				</form>

				{/* Footer note */}
				<p className="text-xs text-center text-muted-foreground">
					Only authorized employee accounts may access this system.
				</p>
			</div>
		</div>
	);
}
