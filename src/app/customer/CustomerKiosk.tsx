"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
	Drawer,
	DrawerClose,
	DrawerContent,
	DrawerDescription,
	DrawerFooter,
	DrawerHeader,
	DrawerTitle,
} from "@/components/ui/drawer";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Toggle } from "@/components/ui/toggle";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { XIcon, ShoppingCartIcon, MessageCircleIcon, SendIcon } from "lucide-react";
import type { DrinkDetails } from "@/app/customer/page";
import { TranslateWidget } from "../translation";

// ─── Types ────────────────────────────────────────────────────────────────────

interface ChatMessage {
	role: "user" | "model";
	content: string;
}

interface OrderDrink {
	drinkId: number;
	displayName: string;
	cost: number;
	toppings: { [key: string]: boolean };
}

interface WheelSegment {
	label: string;
	discount: number;
	color: string;
	freeTopping?: boolean;
}

interface WeatherData {
	temperature: number;       // °F
	humidity: number;          // %
	windspeed: number;         // mph
	winddirection: number;     // degrees 0–360
	weathercode: number;
}

// ─── Weather helpers ──────────────────────────────────────────────────────────

/** WMO weather interpretation codes -> short label */
function weatherLabel(code: number): string {
	if (code === 0) return "Clear";
	if (code === 1) return "Mainly Clear";
	if (code === 2) return "Partly Cloudy";
	if (code === 3) return "Overcast";
	if ([45, 48].includes(code)) return "Foggy";
	if ([51, 53, 55].includes(code)) return "Drizzle";
	if ([61, 63, 65].includes(code)) return "Rain";
	if ([71, 73, 75].includes(code)) return "Snow";
	if ([80, 81, 82].includes(code)) return "Showers";
	if ([95, 96, 99].includes(code)) return "Thunderstorm";
	return "Unknown";
}

/** Compass direction from degrees */
function windDir(deg: number): string {
	const dirs = ["North", "Northeast", "East", "Southeast", "South", "Southwest", "West", "Northwest"];
	return dirs[Math.round(deg / 45) % 8];
}

/** Convert km/h -> mph */
function kphToMph(kph: number): number {
	return Math.round(kph * 0.621371);
}

/** Convert Celsius -> Fahrenheit */
function cToF(c: number): number {
	return Math.round(c * 9 / 5 + 32);
}

// ─── Weather Bar Component ────────────────────────────────────────────────────

function WeatherBar() {
	const [weather, setWeather] = useState<WeatherData | null>(null);
	const [time, setTime] = useState<string>("");
	const [error, setError] = useState(false);

	const fetchWeather = useCallback((lat: number, lon: number) => {
		fetch(
			`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
			`&current_weather=true&hourly=relativehumidity_2m&timezone=auto&forecast_days=1`
		)
			.then((r) => r.json())
			.then((json) => {
				const cw = json.current_weather;
				// Grab humidity for the current hour
				const currentHour = new Date().getHours();
				const humidity: number = json.hourly?.relativehumidity_2m?.[currentHour] ?? 0;
				setWeather({
					temperature: cToF(cw.temperature),
					humidity,
					windspeed: kphToMph(cw.windspeed),
					winddirection: cw.winddirection,
					weathercode: cw.weathercode,
				});
				setError(false);
			})
			.catch(() => setError(true));
	}, []);

	// Clock tick — update every second for accuracy, display HH:MM
	useEffect(() => {
		const tick = () => {
			const now = new Date();
			const h = now.getHours().toString().padStart(2, "0");
			const m = now.getMinutes().toString().padStart(2, "0");
			setTime(`${h}:${m}`);
		};
		tick();
		const id = setInterval(tick, 1000);
		return () => clearInterval(id);
	}, []);

	// Geolocation + initial fetch + refresh every 60 s
	useEffect(() => {
		let lat = 30.6280; // College Station, TX fallback
		let lon = -96.3344;

		const start = (la: number, lo: number) => {
			lat = la; lon = lo;
			fetchWeather(lat, lon);
		};

		navigator.geolocation?.getCurrentPosition(
			(pos) => start(pos.coords.latitude, pos.coords.longitude),
			()    => start(lat, lon)          // fallback on deny
		);

		const id = setInterval(() => fetchWeather(lat, lon), 60_000);
		return () => clearInterval(id);
	}, [fetchWeather]);

	if (error) {
		return (
			<div className="bg-blue-800 text-blue-200 text-xs text-center py-1 px-4 shrink-0">
				Weather unavailable
			</div>
		);
	}

	if (!weather) {
		return (
			<div className="bg-blue-800 text-blue-200 text-xs text-center py-1 px-4 shrink-0">
				Loading weather…
			</div>
		);
	}

	return (
		<div
			className="bg-blue-800 text-blue-100 text-sm px-6 py-1.5 flex items-center justify-between gap-4 shrink-0 flex-wrap"
			aria-label="Current weather conditions"
		>
			{/* Time */}
			<span className="font-semibold tabular-nums" aria-label={`Current time: ${time}`}>
				🕐 {time}
			</span>

			{/* Condition */}
			<span aria-label={`Weather: ${weatherLabel(weather.weathercode)}`}>
				{weather.weathercode === 0 ? "☀️" : weather.weathercode <= 2 ? "🌤️" : weather.weathercode === 3 ? "☁️" : weather.weathercode >= 80 ? "🌧️" : "🌦️"}
				{" "}{weatherLabel(weather.weathercode)}
			</span>

			{/* Temperature */}
			<span aria-label={`Temperature: ${weather.temperature} degrees Fahrenheit`}>
				🌡️ Temperature: {weather.temperature}°F
			</span>

			{/* Humidity */}
			<span aria-label={`Humidity: ${weather.humidity} percent`}>
				💧Humidity: {weather.humidity}%
			</span>

			{/* Wind */}
			<span aria-label={`Wind: ${weather.windspeed} miles per hour from the ${windDir(weather.winddirection)}`}>
				💨 Wind: {weather.windspeed} mph {windDir(weather.winddirection)}
			</span>
		</div>
	);
}

// ─── Constants ────────────────────────────────────────────────────────────────

const TOPPINGS = [
	{ displayName: "Regular Pearls",          toppingId: "regularpearls",          price: 0.75 },
	{ displayName: "Lychee Jelly",            toppingId: "lycheejelly",             price: 0.75 },
	{ displayName: "Pudding",                 toppingId: "pudding",                 price: 0.75 },
	{ displayName: "Ice Cream",               toppingId: "icecream",                price: 0.75 },
	{ displayName: "Mini Pearls",             toppingId: "minipearls",              price: 0.75 },
	{ displayName: "Aiyu Jelly",              toppingId: "aiyujelly",               price: 0.75 },
	{ displayName: "Creama",                  toppingId: "creama",                  price: 1.25 },
	{ displayName: "Sub Creama",              toppingId: "subcreama",               price: 0.25 },
	{ displayName: "Crystal Boba",            toppingId: "crystalboba",             price: 1.00 },
	{ displayName: "Mango Popping Boba",      toppingId: "mangopoppingboba",        price: 1.00 },
	{ displayName: "Strawberry Popping Boba", toppingId: "strawberrypoppingboba",   price: 1.00 },
	{ displayName: "Coffee Jelly",            toppingId: "coffeejelly",             price: 0.75 },
	{ displayName: "Honey Jelly",             toppingId: "honeyjelly",              price: 0.75 },
	{ displayName: "Peach Popping Boba",      toppingId: "peachpoppingboba",        price: 1.00 },
	{ displayName: "Fresh Milk",              toppingId: "freshmilk",               price: 0.50 },
	{ displayName: "Matcha Creama",           toppingId: "matchacreama",            price: 1.00 },
];

const WHEEL_SEGMENTS: WheelSegment[] = [
	{ label: "No Discount",  discount: 0,    color: "#d1d5db" },
	{ label: "5% Off",       discount: 0.05, color: "#86efac" },
	{ label: "No Discount",  discount: 0,    color: "#e5e7eb" },
	{ label: "10% Off",      discount: 0.10, color: "#93c5fd" },
	{ label: "No Discount",  discount: 0,    color: "#d1d5db" },
	{ label: "Free Topping", discount: 0,    color: "#c4b5fd", freeTopping: true },
	{ label: "No Discount",  discount: 0,    color: "#e5e7eb" },
	{ label: "15% Off",      discount: 0.15, color: "#fde68a" },
];

const SEG_COUNT = WHEEL_SEGMENTS.length;
const SEG_ANGLE = 360 / SEG_COUNT;
const TAX_RATE = 0.0825;
const CX = 150, CY = 150, R = 128, R_LABEL = 88;

// ─── SVG Helpers ──────────────────────────────────────────────────────────────

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
	const rad = ((angleDeg - 90) * Math.PI) / 180;
	return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function segmentPath(cx: number, cy: number, r: number, startDeg: number, endDeg: number) {
	const s = polarToCartesian(cx, cy, r, startDeg);
	const e = polarToCartesian(cx, cy, r, endDeg);
	const large = endDeg - startDeg > 180 ? 1 : 0;
	return `M ${cx} ${cy} L ${s.x.toFixed(2)} ${s.y.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${e.x.toFixed(2)} ${e.y.toFixed(2)} Z`;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function CustomerKiosk({ drinks, customerName = "Customer" }: { drinks: DrinkDetails[]; customerName?: string }) {
	// Name entry
	const [nameDialogOpen, setNameDialogOpen] = useState(true);
	const [nameInput, setNameInput] = useState("");
	const [guestName, setGuestName] = useState("");

	// Cart
	const [cart, setCart] = useState<OrderDrink[]>([]);
	const [cartTotal, setCartTotal] = useState(0);

	// Drink customization drawer
	const [customizeOpen, setCustomizeOpen] = useState(false);
	const [selectedDrink, setSelectedDrink] = useState<DrinkDetails | null>(null);
	const [currToppings, setCurrToppings] = useState<{ [id: string]: boolean }>({});
	const [toppingCost, setToppingCost] = useState(0);

	// Discount wheel dialog
	const [wheelOpen, setWheelOpen] = useState(false);
	const [rotation, setRotation] = useState(0);
	const [spinning, setSpinning] = useState(false);
	const [wheelResult, setWheelResult] = useState<WheelSegment | null>(null);
	const [hasSpun, setHasSpun] = useState(false);

	// Discount state (set after spin)
	const [discountPercent, setDiscountPercent] = useState(0);
	const [hasFreeTopping, setHasFreeTopping] = useState(false);

	// Checkout dialog
	const [checkoutOpen, setCheckoutOpen] = useState(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [orderDone, setOrderDone] = useState(false);

	// Chat widget
	const [chatOpen, setChatOpen] = useState(false);
	const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
	const [chatInput, setChatInput] = useState("");
	const [chatLoading, setChatLoading] = useState(false);
	const chatBottomRef = useRef<HTMLDivElement>(null);

	const freeToppingDiscount = hasFreeTopping
		? (() => {
			const prices = cart.flatMap((item) =>
				Object.entries(item.toppings)
					.filter(([, v]) => v)
					.map(([id]) => TOPPINGS.find((t) => t.toppingId === id)?.price ?? 0)
			);
			return prices.length > 0 ? Math.min(...prices) : 0;
		})()
		: 0;
	const discountedTotal = cartTotal * (1 - discountPercent) - freeToppingDiscount;
	const taxAmount = discountedTotal * TAX_RATE;
	const totalWithTax = discountedTotal + taxAmount;
	const displayName = guestName || customerName;

	// Auto-scroll chat to bottom on new messages
	// biome-ignore lint/correctness/useExhaustiveDependencies: scroll on message change
	useEffect(() => {
		chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
	}, [chatMessages]);

	// ── Name entry ──────────────────────────────────────────────────────────

	function handleNameSubmit() {
		const trimmed = nameInput.trim();
		if (!trimmed) return;
		setGuestName(trimmed);
		setNameDialogOpen(false);
	}

	// ── Cart actions ────────────────────────────────────────────────────────

	function openCustomizeFor(drink: DrinkDetails) {
		setSelectedDrink(drink);
		setCurrToppings({});
		setToppingCost(0);
		setCustomizeOpen(true);
	}

	function addToCart() {
		if (!selectedDrink) return;
		const totalItemCost = selectedDrink.cost + toppingCost;
		setCart((prev) => [
			...prev,
			{ ...selectedDrink, cost: totalItemCost, toppings: { ...currToppings } },
		]);
		setCartTotal((prev) => prev + totalItemCost);
		setCustomizeOpen(false);
		setCurrToppings({});
		setToppingCost(0);
	}

	function removeFromCart(index: number) {
		const item = cart[index];
		setCartTotal((prev) => prev - item.cost);
		setCart((prev) => prev.toSpliced(index, 1));
	}

	// ── Wheel actions ───────────────────────────────────────────────────────

	function openWheel() {
		setWheelOpen(true);
	}

	function handleSpin() {
		if (spinning || hasSpun) return;
		setSpinning(true);

		const idx = Math.floor(Math.random() * SEG_COUNT);
		const targetAngle = (360 - (idx + 0.5) * SEG_ANGLE + 360) % 360;
		const currentAngle = rotation % 360;
		let delta = targetAngle - currentAngle;
		if (delta < 0) delta += 360;
		const finalRotation = rotation + 5 * 360 + delta;

		setRotation(finalRotation);

		setTimeout(() => {
			setSpinning(false);
			setHasSpun(true);
			const result = WHEEL_SEGMENTS[idx];
			setWheelResult(result);
			setDiscountPercent(result.discount);
			setHasFreeTopping(!!result.freeTopping);
		}, 4500);
	}

	function handleContinueToCheckout() {
		setWheelOpen(false);
		setCheckoutOpen(true);
	}

	// ── Order submission ────────────────────────────────────────────────────

	async function handlePlaceOrder() {
		setIsSubmitting(true);
		try {
			const res = await fetch("/api/checkout", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					customerName: displayName,
					employeeId: "0",
					cost: totalWithTax,
					tip: 0,
					items: cart.map((drink) => ({
						menuItemId: drink.drinkId,
						name: drink.displayName,
						quantity: 1,
						inventoryItemIds: [],
					})),
				}),
			});

			if (!res.ok) throw new Error("Checkout failed.");
			setOrderDone(true);
		} catch (e) {
			console.error("Order submission failed:", e);
		} finally {
			setIsSubmitting(false);
		}
	}

	function startNewOrder() {
		setCart([]);
		setCartTotal(0);
		setDiscountPercent(0);
		setHasFreeTopping(false);
		setHasSpun(false);
		setWheelResult(null);
		setRotation(0);
		setOrderDone(false);
		setCheckoutOpen(false);
		setWheelOpen(false);
		setGuestName("");
		setNameInput("");
		setNameDialogOpen(true);
	}

	// ── Chat actions ────────────────────────────────────────────────────────

	async function handleChatSend() {
		const text = chatInput.trim();
		if (!text || chatLoading) return;

		const userMsg: ChatMessage = { role: "user", content: text };
		const nextMessages = [...chatMessages, userMsg];
		setChatMessages(nextMessages);
		setChatInput("");
		setChatLoading(true);

		try {
			const res = await fetch("/api/chat", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					messages: nextMessages,
					menuItems: drinks.map((d) => ({ displayName: d.displayName, cost: d.cost })),
				}),
			});
			const data = await res.json();
			setChatMessages((prev) => [
				...prev,
				{ role: "model", content: data.reply ?? "Sorry, I couldn't get a response." },
			]);
		} catch {
			setChatMessages((prev) => [
				...prev,
				{ role: "model", content: "Sorry, something went wrong. Please try again." },
			]);
		} finally {
			setChatLoading(false);
		}
	}

	// ── Render ──────────────────────────────────────────────────────────────

	return (
		<div className="flex flex-col h-full overflow-hidden bg-background">
			{/* ── Name Entry Dialog ──────────────────────────────────────────────── */}
			<Dialog open={nameDialogOpen} onOpenChange={() => {}}>
				<DialogContent className="max-w-sm" showCloseButton={false}>
					<DialogHeader>
						<DialogTitle className="text-2xl font-bold text-center">
							Welcome!
						</DialogTitle>
						<DialogDescription className="text-center text-base">
							Please enter your name to get started.
						</DialogDescription>
					</DialogHeader>
					<div className="flex flex-col gap-3 py-2">
						<Input
							type="text"
							placeholder="Your name"
							value={nameInput}
							onChange={(e) => setNameInput(e.target.value)}
							onKeyDown={(e) => { if (e.key === "Enter") handleNameSubmit(); }}
							className="text-lg py-5"
							autoFocus
							aria-label="Enter your name"
						/>
					</div>
					<DialogFooter>
						<Button
							size="lg"
							className="w-full py-6 text-lg bg-blue-700 hover:bg-blue-800 text-white rounded-xl"
							onClick={handleNameSubmit}
							disabled={!nameInput.trim()}
							aria-label="Submit your name and start ordering"
						>
							Start Ordering
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>

			{/* ── Header ────────────────────────────────────────────────────────── */}
			<header className="bg-blue-900 text-white flex items-center justify-between px-8 py-4 shadow-md shrink-0">
				<span className="text-2xl font-semibold tracking-tight text-white">
					Welcome, {displayName}
				</span>
				<div className="flex items-center gap-4">
					<div style={ {backgroundColor: 'white', padding: '5px'}}>
						<TranslateWidget />
					</div>
					<div
						className="flex items-center gap-2 text-blue-100"
						aria-label={`${cart.length} item${cart.length !== 1 ? "s" : ""} in your order`}
					>
						<ShoppingCartIcon className="w-6 h-6" aria-hidden="true" />
						<span className="text-xl font-semibold text-white">
							{cart.length} item{cart.length !== 1 ? "s" : ""}
						</span>
					</div>
				</div>
			</header>

			{/* ── Weather Bar ───────────────────────────────────────────────────── */}
			<WeatherBar />

			{/* Main area */}
			<div className="flex flex-1 overflow-hidden bg-background">
				{/* Menu grid */}
				<main className="flex-1 overflow-y-auto p-6 bg-background" aria-label="Menu">
					<h2 className="text-2xl font-semibold text-foreground mb-4">Our Menu</h2>
					{drinks.length === 0 ? (
						<p className="text-center text-muted-foreground text-xl mt-20">
							Menu is loading — please ask a team member for assistance.
						</p>
					) : (
						<div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
							{drinks.map((drink) => (
								<Button
									key={drink.drinkId}
									variant="outline"
									onClick={() => openCustomizeFor(drink)}
									className="h-auto min-h-24 flex flex-col items-start gap-1 p-6 border-2 border-blue-400 bg-background hover:bg-muted text-left rounded-2xl focus:ring-4 focus:ring-blue-500 focus:ring-offset-2 whitespace-normal shadow-sm"
									aria-label={`${drink.displayName}, $${drink.cost.toFixed(2)}, tap to customize and add to order`}
								>
									<span className="text-lg font-semibold text-foreground leading-tight">
										{drink.displayName}
									</span>
									<span className="text-blue-700 dark:text-blue-400 font-bold text-xl">
										${drink.cost.toFixed(2)}
									</span>
								</Button>
							))}
						</div>
					)}
				</main>

				{/* Cart sidebar */}
				<aside
					className="w-80 bg-background border-l border-border flex flex-col shadow-inner shrink-0"
					aria-label="Your order"
				>
					<div className="px-5 py-4 border-b border-border bg-blue-900 shrink-0">
						<h2 className="text-xl font-bold text-white">Your Order</h2>
					</div>

					<div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-2">
						{cart.length === 0 ? (
							<p className="text-muted-foreground text-center mt-8 text-base">
								No items yet — tap a drink to add it!
							</p>
						) : (
							cart.map((item, i) => {
								const toppingNames = Object.entries(item.toppings)
									.filter(([, sel]) => sel)
									.map(([id]) => TOPPINGS.find((t) => t.toppingId === id)?.displayName)
									.filter(Boolean);
								return (
									<div
										key={i}
										className="flex items-start gap-2 bg-muted border-2 border-border rounded-xl p-3"
									>
										<div className="flex-1 min-w-0">
											<div className="font-medium text-foreground text-sm leading-tight">
												{item.displayName}
											</div>
											{toppingNames.length > 0 && (
												<div className="text-xs text-muted-foreground mt-0.5">
													{toppingNames.join(", ")}
												</div>
											)}
											<div className="text-blue-700 dark:text-blue-400 font-semibold text-sm mt-1">
												${item.cost.toFixed(2)}
											</div>
										</div>
										<button
											onClick={() => removeFromCart(i)}
											className="shrink-0 p-1 rounded-lg text-muted-foreground hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950 focus:outline-none focus:ring-2 focus:ring-red-400"
											aria-label={`Remove ${item.displayName} from order`}
										>
											<XIcon className="w-4 h-4" aria-hidden="true" />
										</button>
									</div>
								);
							})
						)}
					</div>

					{/* Cart footer */}
					<div className="px-4 py-4 border-t border-border bg-muted flex flex-col gap-3 shrink-0">
						{discountPercent > 0 && (
							<div className="flex justify-between items-center text-sm">
								<span className="text-muted-foreground line-through">${cartTotal.toFixed(2)}</span>
								<Badge className="bg-green-100 text-green-800 border border-green-300 dark:bg-green-900 dark:text-green-200 dark:border-green-700 px-2">
									{Math.round(discountPercent * 100)}% off
								</Badge>
							</div>
						)}
						{hasFreeTopping && (
							<Badge className="bg-violet-100 text-violet-800 border border-violet-300 dark:bg-violet-900 dark:text-violet-200 dark:border-violet-700 text-center justify-center py-1">
								Free topping applied!
							</Badge>
						)}
						<div className="flex justify-between items-center text-sm text-muted-foreground">
							<span>Tax ({(TAX_RATE * 100).toFixed(2)}%)</span>
							<span>${taxAmount.toFixed(2)}</span>
						</div>
						<div className="flex justify-between items-center font-bold text-lg text-foreground">
							<span>Total</span>
							<span>${totalWithTax.toFixed(2)}</span>
						</div>
						<Button
							className="w-full py-6 text-lg bg-blue-700 hover:bg-blue-800 text-white rounded-xl"
							disabled={cart.length === 0}
							onClick={openWheel}
							aria-label={
								cart.length === 0
									? "Add items to your order before checking out"
									: "Proceed to checkout"
							}
						>
							Checkout
						</Button>
					</div>
				</aside>
			</div>

			{/* ── Drink Customization Drawer ─────────────────────────────────────── */}
			<Drawer
				open={customizeOpen}
				onOpenChange={(open) => {
					if (!open) { setCurrToppings({}); setToppingCost(0); }
					setCustomizeOpen(open);
				}}
			>
				<DrawerContent className="flex flex-col max-h-[90vh]">
					<DrawerHeader className="shrink-0">
						<DrawerTitle className="text-2xl">{selectedDrink?.displayName}</DrawerTitle>
						<DrawerDescription className="text-xl font-semibold text-blue-700">
							${((selectedDrink?.cost ?? 0) + toppingCost).toFixed(2)}
						</DrawerDescription>
					</DrawerHeader>

					<div className="px-4 overflow-y-auto flex-1 pb-2">
						<p className="text-base text-gray-600 mb-3 font-medium">
							Choose your toppings (optional):
						</p>
						<div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
							{TOPPINGS.map((topping) => (
								<Toggle
									key={topping.toppingId}
									variant="outline"
									className="py-6 text-base flex flex-col gap-1 rounded-xl h-auto"
									aria-label={`${topping.displayName}, add $${topping.price.toFixed(2)}`}
									onPressedChange={(pressed) => {
										setCurrToppings((prev) => ({ ...prev, [topping.toppingId]: pressed }));
										setToppingCost((prev) => pressed ? prev + topping.price : prev - topping.price);
									}}
								>
									<span>{topping.displayName}</span>
									<span className="text-xs text-muted-foreground">
										+${topping.price.toFixed(2)}
									</span>
								</Toggle>
							))}
						</div>
					</div>

					<DrawerFooter className="shrink-0">
						<Button
							size="lg"
							className="py-6 text-lg bg-blue-700 hover:bg-blue-800 text-white rounded-xl boarder-0 w-full"
							onClick={addToCart}
							aria-label={`Add ${selectedDrink?.displayName} to order for $${((selectedDrink?.cost ?? 0) + toppingCost).toFixed(2)}`}
						>
							Add to Order — ${((selectedDrink?.cost ?? 0) + toppingCost).toFixed(2)}
						</Button>
						<DrawerClose asChild>
							<Button size="lg" variant="outline" className="rounded-xl py-6 text-lg">
								Cancel
							</Button>
						</DrawerClose>
					</DrawerFooter>
				</DrawerContent>
			</Drawer>

			{/* ── Discount Wheel Dialog ──────────────────────────────────────────── */}
			<Dialog
				open={wheelOpen}
				onOpenChange={(open) => { if (!spinning) setWheelOpen(open); }}
			>
				<DialogContent className="max-w-lg" showCloseButton={!spinning}>
					<DialogHeader>
						<DialogTitle className="text-2xl font-bold text-center">
							Spin for a Discount!
						</DialogTitle>
						<DialogDescription className="text-center text-base">
							Spin the wheel for a chance to save on your order. One spin per checkout!
						</DialogDescription>
					</DialogHeader>

					<div className="relative flex justify-center items-center my-2">
						<div
							className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1 z-10 text-3xl leading-none text-blue-800"
							aria-hidden="true"
						>
							▼
						</div>
						<svg
							viewBox="0 0 300 300"
							width={280}
							height={280}
							style={{
								transform: `rotate(${rotation}deg)`,
								transition: spinning
									? "transform 4s cubic-bezier(0.17, 0.67, 0.12, 0.99)"
									: "none",
							}}
							aria-hidden="true"
						>
							{WHEEL_SEGMENTS.map((seg, i) => {
								const startDeg = i * SEG_ANGLE;
								const endDeg = (i + 1) * SEG_ANGLE;
								const midDeg = startDeg + SEG_ANGLE / 2;
								const labelPos = polarToCartesian(CX, CY, R_LABEL, midDeg);
								const lines = seg.label.split(" ");
								return (
									<g key={i}>
										<path
											d={segmentPath(CX, CY, R, startDeg, endDeg)}
											fill={seg.color}
											stroke="white"
											strokeWidth="2"
										/>
										<text
											x={labelPos.x}
											y={labelPos.y}
											textAnchor="middle"
											dominantBaseline="middle"
											fontSize="11"
											fontWeight="bold"
											fill="#1f2937"
											transform={`rotate(${midDeg}, ${labelPos.x}, ${labelPos.y})`}
										>
											{lines.map((line, li) => (
												<tspan
													key={li}
													x={labelPos.x}
													dy={li === 0 ? `-${(lines.length - 1) * 0.6}em` : "1.2em"}
												>
													{line}
												</tspan>
											))}
										</text>
									</g>
								);
							})}
							<circle cx={CX} cy={CY} r={18} fill="white" stroke="#d1d5db" strokeWidth="2" />
						</svg>
					</div>

					<div aria-live="polite" aria-atomic="true" className="sr-only">
						{wheelResult && (
							wheelResult.freeTopping
								? "You won a free topping!"
								: wheelResult.discount > 0
									? `You won ${Math.round(wheelResult.discount * 100)}% off your order!`
									: "No discount this time."
						)}
					</div>

					{wheelResult && (
						<div className="py-3 px-4 rounded-xl bg-muted border border-border text-center text-base font-semibold text-foreground">
							{wheelResult.freeTopping
								? "Free topping — applied to your order!"
								: wheelResult.discount > 0
									? `You got ${Math.round(wheelResult.discount * 100)}% off your order!`
									: "Better luck next time — no discount this spin."}
						</div>
					)}

					<div className="flex flex-col gap-2">
						{!hasSpun ? (
							<Button
								size="lg"
								className="py-6 text-xl bg-blue-700 hover:bg-blue-800 text-white rounded-xl w-full"
								onClick={handleSpin}
								disabled={spinning}
								aria-label="Spin the discount wheel"
							>
								{spinning ? <Spinner data-icon="inline-end" /> : "Spin!"}
							</Button>
						) : (
							<Button
								size="lg"
								className="py-6 text-xl bg-blue-700 hover:bg-blue-800 text-white rounded-xl w-full"
								onClick={handleContinueToCheckout}
								aria-label="Continue to checkout"
							>
								Continue to Checkout →
							</Button>
						)}
						{!spinning && (
							<Button
								variant="outline"
								size="lg"
								className="rounded-xl py-5 text-base"
								onClick={() => setWheelOpen(false)}
							>
								Back to Menu
							</Button>
						)}
					</div>
				</DialogContent>
			</Dialog>

			{/* ── Checkout Dialog ────────────────────────────────────────────────── */}
			<Dialog
				open={checkoutOpen}
				onOpenChange={(open) => { if (!isSubmitting) setCheckoutOpen(open); }}
			>
				<DialogContent className="max-w-md" showCloseButton={!isSubmitting}>
					<DialogHeader>
						<DialogTitle className="text-2xl">
							{orderDone ? "Order Placed!" : "Review Your Order"}
						</DialogTitle>
						<DialogDescription>
							{orderDone
								? "Your order has been sent to the kitchen. Thank you!"
								: "Confirm your items below, then place your order."}
						</DialogDescription>
					</DialogHeader>

					{orderDone ? (
						<div className="flex flex-col gap-4 py-4">
							<p className="text-center text-base text-gray-400">
								Order placed, please wait for your name to be called.
							</p>
							<Button
								size="lg"
								className="py-6 text-lg bg-blue-700 hover:bg-blue-800 text-white rounded-xl"
								onClick={startNewOrder}
							>
								Start New Order
							</Button>
						</div>
					) : (
						<div className="flex flex-col gap-4 py-2">
							<div className="flex flex-col gap-1.5 max-h-48 overflow-y-auto">
								{cart.map((item, i) => (
									<div key={i} className="flex justify-between items-center text-sm border border-border rounded-lg px-3 py-2 bg-muted">
										<span className="text-foreground font-medium">{item.displayName}</span>
										<span className="font-bold text-muted-foreground shrink-0 ml-2">${item.cost.toFixed(2)}</span>
									</div>
								))}
								<div className="border-t border-border pt-2 mt-1 flex flex-col gap-1">
									{discountPercent > 0 && (
										<div className="flex justify-between text-sm text-green-600 dark:text-green-400 font-medium">
											<span>Discount ({Math.round(discountPercent * 100)}% off)</span>
											<span>-${(cartTotal - discountedTotal).toFixed(2)}</span>
										</div>
									)}
									{hasFreeTopping && freeToppingDiscount > 0 && (
										<div className="flex justify-between text-sm text-violet-600 dark:text-violet-400 font-medium">
											<span>Free Topping</span>
											<span>-${freeToppingDiscount.toFixed(2)}</span>
										</div>
									)}
									<div className="flex justify-between text-sm text-muted-foreground">
										<span>Tax ({(TAX_RATE * 100).toFixed(2)}%)</span>
										<span>${taxAmount.toFixed(2)}</span>
									</div>
									<div className="flex justify-between font-bold text-base text-foreground mt-1">
										<span>Total</span>
										<span>${totalWithTax.toFixed(2)}</span>
									</div>
								</div>
							</div>

							<Button
								size="lg"
								className="py-6 text-lg bg-blue-700 hover:bg-blue-800 text-white rounded-xl"
								onClick={handlePlaceOrder}
								disabled={isSubmitting}
								aria-label="Place your order"
							>
								{isSubmitting ? <Spinner data-icon="inline-end" /> : "Place Order"}
							</Button>
							<Button
								variant="outline"
								size="lg"
								className="rounded-xl py-5 text-base"
								onClick={() => setCheckoutOpen(false)}
								disabled={isSubmitting}
							>
								Back
							</Button>
						</div>
					)}
				</DialogContent>
			</Dialog>

			{/* ── Chat Widget ────────────────────────────────────────────────────── */}
			{!nameDialogOpen && (
				<>
					<button
						type="button"
						onClick={() => setChatOpen((o) => !o)}
						className="fixed bottom-6 left-6 z-50 flex items-center gap-2 bg-blue-700 hover:bg-blue-800 text-white px-5 py-4 rounded-full shadow-lg focus:outline-none focus:ring-4 focus:ring-blue-400 focus:ring-offset-2 text-base font-semibold"
						aria-label={chatOpen ? "Close assistant" : "Ask Glooby, our menu assistant"}
						aria-expanded={chatOpen}
					>
						<MessageCircleIcon className="w-6 h-6" aria-hidden="true" />
						Ask Glooby
					</button>

					{chatOpen && (
						<div
							role="dialog"
							aria-label="Glooby — menu assistant"
							aria-modal="false"
							className="fixed bottom-24 left-6 z-50 w-80 bg-background border border-border rounded-2xl shadow-2xl flex flex-col overflow-hidden"
							style={{ maxHeight: "60vh" }}
						>
							<div className="bg-blue-900 px-4 py-3 flex items-center justify-between shrink-0">
								<span className="text-white font-bold text-base">Glooby — Menu Assistant</span>
								<button
									type="button"
									onClick={() => setChatOpen(false)}
									className="text-blue-200 hover:text-white focus:outline-none focus:ring-2 focus:ring-white rounded"
									aria-label="Close chat"
								>
									<XIcon className="w-5 h-5" aria-hidden="true" />
								</button>
							</div>

							<div
								className="flex-1 overflow-y-auto px-3 py-3 flex flex-col gap-2"
								aria-live="polite"
								aria-atomic="false"
							>
								{chatMessages.length === 0 && (
									<p className="text-muted-foreground text-sm text-center mt-4">
										Hi! I'm Glooby 👋 Ask me anything about our menu!
									</p>
								)}
								{chatMessages.map((msg, i) => (
									<div
										key={i}
										className={`max-w-[85%] px-3 py-2 rounded-xl text-sm leading-snug ${
											msg.role === "user"
												? "self-end bg-blue-700 text-white rounded-br-sm"
												: "self-start bg-muted text-foreground rounded-bl-sm border border-border"
										}`}
									>
										{msg.content}
									</div>
								))}
								{chatLoading && (
									<div className="self-start bg-muted text-muted-foreground text-sm px-3 py-2 rounded-xl rounded-bl-sm border border-border">
										Glooby is typing…
									</div>
								)}
								<div ref={chatBottomRef} />
							</div>

							<div className="px-3 py-2 border-t border-border flex gap-2 shrink-0 bg-background">
								<Input
									value={chatInput}
									onChange={(e) => setChatInput(e.target.value)}
									onKeyDown={(e) => { if (e.key === "Enter") handleChatSend(); }}
									placeholder="Ask about the menu…"
									className="flex-1 text-sm"
									aria-label="Type your question"
									disabled={chatLoading}
								/>
								<button
									type="button"
									onClick={handleChatSend}
									disabled={!chatInput.trim() || chatLoading}
									className="shrink-0 p-2 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-40 text-white focus:outline-none focus:ring-2 focus:ring-blue-400"
									aria-label="Send message"
								>
									<SendIcon className="w-4 h-4" aria-hidden="true" />
								</button>
							</div>
						</div>
					)}
				</>
			)}
		</div>
	);
}