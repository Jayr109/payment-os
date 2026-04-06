import type { NextConfig } from "next";

const nextConfig: NextConfig = {
	allowedDevOrigins: ["blakeslaptop.rat-newton.ts.net"],
	images: {
		remotePatterns: [
			{ protocol: "https", hostname: "avatars.githubusercontent.com" },
		],
	},
};

export default nextConfig;
