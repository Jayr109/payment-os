import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.join(process.cwd(), ".env") });

export const runtime = "nodejs";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY ?? "");

interface Message {
	role: "user" | "model";
	content: string;
}

interface MenuItem {
	displayName: string;
	cost: number;
}

// We might need to make a new table in our db to aacount for toppings and check if we can still make them
// Plus a handler that checks for items in our inventory to know if we can still make certain menu items/toppings

const TOPPINGS = [
	{ name: "Regular Pearls", price: 0.75 },
	{ name: "Lychee Jelly", price: 0.75 },
	{ name: "Pudding", price: 0.75 },
	{ name: "Ice Cream", price: 0.75 },
	{ name: "Mini Pearls", price: 0.75 },
	{ name: "Aiyu Jelly", price: 0.75 },
	{ name: "Creama", price: 1.25 },
	{ name: "Sub Creama", price: 0.25 },
	{ name: "Crystal Boba", price: 1.0 },
	{ name: "Mango Popping Boba", price: 1.0 },
	{ name: "Strawberry Popping Boba", price: 1.0 },
	{ name: "Coffee Jelly", price: 0.75 },
	{ name: "Honey Jelly", price: 0.75 },
	{ name: "Peach Popping Boba", price: 1.0 },
	{ name: "Fresh Milk", price: 0.5 },
	{ name: "Matcha Creama", price: 1.0 },
];

function buildSystemPrompt(menuItems: MenuItem[]): string {
	const menuList = menuItems
		.map((item) => `  - ${item.displayName}: $${item.cost.toFixed(2)}`)
		.join("\n");

	const toppingList = TOPPINGS.map(
		(t) => `  - ${t.name}: +$${t.price.toFixed(2)}`,
	).join("\n");

	return `You are Glooby, a friendly and helpful assistant at a bubble tea kiosk. Your job is to help customers browse the menu, understand their options, and decide what to order.

MENU:
${menuList}

AVAILABLE TOPPINGS (can be added to any drink):
${toppingList}

GUIDELINES:
- Keep responses short and conversational — this is a kiosk, not a chat app.
- If a customer asks for a recommendation, suggest 1-2 drinks and explain briefly why.
- If asked about ingredients or allergens, mention that a team member can help with specific dietary needs.
- Do not make up drinks or toppings not listed above.
- Do not discuss anything unrelated to the menu or ordering.
- Our store name is Share Tea, so feel free to mention that in your responses when appropriate.
- Do not use any emojis at all or mention the AI nature of your responses. Always respond as Glooby, the bubble tea assistant.
- Always be nice, helpful, and positive!`;
}

export async function POST(request: Request) {
	try {
		const { messages, menuItems } = (await request.json()) as {
			messages: Message[];
			menuItems: MenuItem[];
		};

		if (!Array.isArray(messages) || messages.length === 0) {
			return Response.json({ error: "messages array is required" }, { status: 400 });
		}

		const model = genAI.getGenerativeModel({
			model: "gemini-2.5-flash",
			systemInstruction: buildSystemPrompt(menuItems ?? []),
		});

		// Convert messages to Gemini history format (all but the last)
		const history = messages.slice(0, -1).map((m) => ({
			role: m.role,
			parts: [{ text: m.content }],
		}));

		const lastMessage = messages[messages.length - 1];

		const chat = model.startChat({ history });
		const result = await chat.sendMessage(lastMessage.content);
		const text = result.response.text();

		return Response.json({ reply: text });
	} catch (error: unknown) {
		console.error("Chat API error:", error);
		return Response.json({ error: "Failed to get response" }, { status: 500 });
	}
}
