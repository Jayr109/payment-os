import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

export const runtime = "nodejs";

// Sends Win+Ctrl+Enter via keybd_event — the Windows Narrator toggle shortcut.
// Encoded as UTF-16LE base64 for -EncodedCommand to avoid shell quoting issues.
const TOGGLE_ENCODED = Buffer.from(
	[
		`Add-Type -Name Keys -Namespace Win32 -MemberDefinition '[DllImport("user32.dll")] public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, int dwExtraInfo);'`,
		`[Win32.Keys]::keybd_event(0x5B,0,0,0)`,
		`[Win32.Keys]::keybd_event(0x11,0,0,0)`,
		`[Win32.Keys]::keybd_event(0x0D,0,0,0)`,
		`[Win32.Keys]::keybd_event(0x0D,0,2,0)`,
		`[Win32.Keys]::keybd_event(0x11,0,2,0)`,
		`[Win32.Keys]::keybd_event(0x5B,0,2,0)`,
	].join("\r\n"),
	"utf16le"
).toString("base64");

export async function POST() {
	try {
		await execAsync(`powershell.exe -EncodedCommand ${TOGGLE_ENCODED}`);
		return Response.json({ ok: true });
	} catch (error) {
		console.error("Narrator toggle error:", error);
		return Response.json({ error: "Failed to send keystroke" }, { status: 500 });
	}
}
