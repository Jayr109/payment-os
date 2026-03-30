import Image from "next/image";
import BigButton from "@/components/bigButton";
import Link from "next/link";

export default function Home() {
	return (
		<div className="flex flex-col flex-1 items-center justify-center font-sans bg-zinc-50 dark:bg-black"
		>
			<main className="flex flex-1 w-full max-w-3xl flex-col items-center justify-between py-32 px-16 bg-white dark:bg-black sm:items-start">
				<BigButton ><Link href="cashier"></Link></BigButton>
				<BigButton text={"Customer view"} link="customer"/>
				<BigButton text={"Manager view"} link="manager"/>
			</main>
		</div>
	);
}
