import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
	allowedDevOrigins: ["blakeslaptop.rat-newton.ts.net"],
	images: {
		remotePatterns: [
			{ protocol: "https", hostname: "avatars.githubusercontent.com" },
		],
	},
	turbopack: {
		root: path.resolve(__dirname),
	},
};

export default nextConfig;
