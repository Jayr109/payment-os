export default function CustomerLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return (
		<div className="h-screen flex flex-col overflow-hidden bg-background text-foreground">
			{children}
		</div>
	);
}
