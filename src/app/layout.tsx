import type { Metadata } from "next";
import { Geist_Mono, Inter } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";

import { ThemeProvider } from "@/components/themeProvider";
import {SidebarProvider} from "@/components/ui/sidebar";
import NextAuthSessionProvider from "@/components/sessionProvider";

import GoogleTranslate from "./translation/GoogleTranslate";
import TranslatePatch from "@/components/translatePatch";

const inter = Inter({subsets:['latin'],variable:'--font-sans'});

const geistMono = Geist_Mono({
	variable: "--font-geist-mono",
	subsets: ["latin"],
});

export const metadata: Metadata = {
	title: "Boba POS System - Team 84",
	description: "POS system for a boba shop.",
};

export default function RootLayout({children,}: Readonly<{children: React.ReactNode;}>) {
	return (
		<>
			<html suppressHydrationWarning lang="en" className={cn("h-full", "antialiased", geistMono.variable, "font-sans", inter.variable)}>
				<head/>
				<body suppressHydrationWarning className="h-screen flex flex-col overflow-auto flex-1">
					<GoogleTranslate/>
					<TranslatePatch/>
					<ThemeProvider
						attribute="class"
						defaultTheme="system"
						enableSystem
						disableTransitionOnChange
					>
						<NextAuthSessionProvider>
							<SidebarProvider
								defaultOpen={true}
							>
								{children}
							</SidebarProvider>
						</NextAuthSessionProvider>
					</ThemeProvider>
				</body>
			</html>
		</>
	);
}