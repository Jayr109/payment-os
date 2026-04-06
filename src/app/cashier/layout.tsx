export default function CashierLayout({
	                                   children,
                                   }: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<div className="h-screen flex flex-col overflow-auto flex-1">
			<div className="bg-secondary text-center text-4xl px-4 py-2 border-b-2 border-b">Cashier View</div>
			{children}
		</div>
	);
}
