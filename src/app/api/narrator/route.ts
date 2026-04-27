import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

export const runtime = "nodejs";

async function isNarratorRunning(): Promise<boolean> {
	try {
		await execAsync('powershell.exe -Command "Get-Process -Name narrator -ErrorAction Stop"');
		return true;
	} catch {
		return false;
	}
}

export async function GET() {
	const running = await isNarratorRunning();
	return Response.json({ running });
}

export async function POST() {
	try {
		const running = await isNarratorRunning();
		if (running) {
			await execAsync('powershell.exe -Command "Stop-Process -Name narrator -Force -ErrorAction SilentlyContinue"');
			return Response.json({ running: false });
		}
		await execAsync('powershell.exe -Command "Start-Process narrator"');
		return Response.json({ running: true });
	} catch (error) {
		console.error("Narrator toggle error:", error);
		return Response.json({ error: "Failed to toggle narrator" }, { status: 500 });
	}
}
