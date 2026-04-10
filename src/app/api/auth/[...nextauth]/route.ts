import NextAuth, { type NextAuthOptions } from "next-auth";
import GitHubProvider from "next-auth/providers/github";

export const authOptions: NextAuthOptions = {
	providers: [
		GitHubProvider({
			clientId: process.env.GITHUB_ID!,
			clientSecret: process.env.GITHUB_SECRET!,
			issuer: "https://github.com/login/oauth"
		}),
	],
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };