import {Button} from "@/components/ui/button";
import Link from "next/link";

// TODO: implement proper middleware here maybe?
export default function Home() {
	return (
		<div className="flex flex-col flex-1 items-center justify-center font-sans bg-zinc-50 dark:bg-black">
			<main className="flex flex-1 w-full max-w-3xl flex-col items-center justify-between py-32 px-16 bg-white dark:bg-black sm:items-start">
				<Button size="lg" className="w-full text-2xl" asChild><Link href="/login?callbackUrl=/cashier">Cashier</Link></Button>
				<Button size="lg" className="w-full text-2xl" asChild><Link href="/login?callbackUrl=/manager">Manager</Link></Button>
				<Button size="lg" className="w-full text-2xl" asChild><Link href="/customer">Customer</Link></Button>
			</main>
		</div>
	);
}
