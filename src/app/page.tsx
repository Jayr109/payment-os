"use client";

import { Button } from "@/components/ui/button";
import Link from "next/link";
import { TranslateWidget } from "./translation";

export default function Home() {
	return (
		<div className="flex flex-col flex-1 items-center justify-center font-sans bg-zinc-50 dark:bg-black">
			<main className="flex flex-1 w-full max-w-3xl flex-col items-center justify-between py-32 px-16 bg-white dark:bg-black sm:items-start" aria-labelledby="portal-heading">
				<div className="w-full flex justify-end mb-4">
					<TranslateWidget />
				</div>
				<h1 id="portal-heading" className="sr-only">Boba POS Portal — choose your role</h1>
				<Button size="lg" className="w-full text-2xl" asChild>
					<Link href="/login?callbackUrl=/cashier" aria-label="Sign in as Cashier">Cashier</Link>
				</Button>
				<Button size="lg" className="w-full text-2xl" asChild>
					<Link href="/login?callbackUrl=/manager" aria-label="Sign in as Manager">Manager</Link>
				</Button>
				<Button size="lg" className="w-full text-2xl" asChild>
					<Link href="/customer" aria-label="Continue as Customer to self-order kiosk">Customer</Link>
				</Button>
			</main>
		</div>
	);
}
