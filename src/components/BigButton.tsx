import Link from "next/link";

export default function BigButton({text, link} : {text: string, link: string}) {
	return (
		<Link className="bg-blue-500 w-full mx-4 px-4 py-2 text-center align-middle rounded-xl" href={link}>
			{text}
		</Link>
	)
}