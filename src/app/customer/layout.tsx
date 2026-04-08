export default function CustomerLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return (
		<div className="h-screen flex flex-col overflow-hidden bg-white text-gray-900">
			{children}
		</div>
	);
}
