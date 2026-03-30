export default function CashierLayout({
	                                   children,
                                   }: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<>
			<div className="bg-blue-950 text-center text-4xl px-4 py-2 border-b-2 border-b-white">Cashier View</div>
			{children}
		</>
	);
}
