"use client";

import { useState, useRef, useEffect, useCallback, memo } from "react";
import { TranslateWidget } from "../translation";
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
import { XIcon, ShoppingCartIcon, MessageCircleIcon, SendIcon, RefreshCwIcon, Volume2Icon, CopyIcon } from "lucide-react";
import { v4 } from "uuid";
import type { DrinkDetails } from "@/app/customer/page";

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
	size: string;
	temperature: string;
	iceLevel: string;
	sugarLevel: string;
}

interface WheelSegment {
	label: string;
	discount: number;
	color: string;
	freeTopping?: boolean;
}

// ─── Weather types & helpers ──────────────────────────────────────────────────

interface WeatherData {
	temperature: number;       // °F
	humidity: number;          // %
	windspeed: number;         // mph
	winddirection: number;     // degrees 0–360
	weathercode: number;
}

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

function windDir(deg: number): string {
	const dirs = ["North", "Northeast", "East", "Southeast", "South", "Southwest", "West", "Northwest"];
	return dirs[Math.round(deg / 45) % 8];
}

function kphToMph(kph: number): number {
	return Math.round(kph * 0.621371);
}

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

	useEffect(() => {
		let lat = 30.6280;
		let lon = -96.3344;

		const start = (la: number, lo: number) => {
			lat = la; lon = lo;
			fetchWeather(lat, lon);
		};

		navigator.geolocation?.getCurrentPosition(
			(pos) => start(pos.coords.latitude, pos.coords.longitude),
			()    => start(lat, lon)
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
			translate="no"
		>
			<span className="font-semibold tabular-nums" aria-label={`Current time: ${time}`}>
				🕐 {time}
			</span>
			<span aria-label={`Weather: ${weatherLabel(weather.weathercode)}`}>
				{weather.weathercode === 0 ? "☀️" : weather.weathercode <= 2 ? "🌤️" : weather.weathercode === 3 ? "☁️" : weather.weathercode >= 80 ? "🌧️" : "🌦️"}
				{" "}{weatherLabel(weather.weathercode)}
			</span>
			<span aria-label={`Temperature: ${weather.temperature} degrees Fahrenheit`}>
				🌡️ Temperature: {weather.temperature}°F
			</span>
			<span aria-label={`Humidity: ${weather.humidity} percent`}>
				💧Humidity: {weather.humidity}%
			</span>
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
const CX = 150, CY = 150, R = 128, R_LABEL = 88;

const TEMPERATURES = [
	{ value: "iced", label: "Iced" },
	{ value: "hot",  label: "Hot"  },
];

const ICE_LEVELS = [
	{ value: "none",    label: "No Ice"     },
	{ value: "light",   label: "Light Ice"  },
	{ value: "regular", label: "Regular"    },
	{ value: "extra",   label: "Extra Ice"  },
];

const SUGAR_LEVELS = [
	{ value: "0%",   label: "0%"   },
	{ value: "30%",  label: "30%"  },
	{ value: "50%",  label: "50%"  },
	{ value: "70%",  label: "70%"  },
	{ value: "100%", label: "100%" },
	{ value: "120%", label: "120%" },
];

const SIZES = [
	{ value: "small",   label: "Small (-$0.50)"  },
	{ value: "regular", label: "Regular"          },
	{ value: "large",   label: "Large (+$1.00)"   },
];

const SIZE_EXTRA_COST: Record<string, number> = {
	small:   -0.50,
	regular:  0,
	large:    1.00,
};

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

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getCustomSummary(item: OrderDrink): string {
	const parts: string[] = [item.size === "large" ? "Large" : item.size === "small" ? "Small" : "Regular"];
	parts.push(item.temperature === "hot" ? "Hot" : "Iced");
	if (item.temperature !== "hot" && item.iceLevel !== "regular") {
		const labels: Record<string, string> = { none: "No Ice", light: "Light Ice", extra: "Extra Ice" };
		if (labels[item.iceLevel]) parts.push(labels[item.iceLevel]);
	}
	if (item.sugarLevel !== "100%") parts.push(`Sugar: ${item.sugarLevel}`);
	return parts.join(" · ");
}

function OptionGroup({
	label,
	options,
	value,
	onChange,
}: {
	label: string;
	options: { value: string; label: string }[];
	value: string;
	onChange: (v: string) => void;
}) {
	return (
		<div className="flex flex-col gap-2">
			<span className="text-sm font-medium text-gray-600">{label}</span>
			<div className="flex flex-wrap gap-2" role="group" aria-label={label}>
				{options.map((opt) => (
					<button
						key={opt.value}
						type="button"
						onClick={() => onChange(opt.value)}
						aria-pressed={value === opt.value}
						className={`px-3 py-1.5 rounded-lg text-sm font-medium border-2 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-400 ${
							value === opt.value
								? "bg-blue-700 text-white border-blue-700"
								: "bg-background text-foreground border-border hover:bg-muted"
						}`}
					>
						{opt.label}
					</button>
				))}
			</div>
		</div>
	);
}

// ─── CartItem ─────────────────────────────────────────────────────────────────
// Memoized so React doesn't re-render it on unrelated CustomerKiosk state
// changes (chat, wheel, dialogs) — preserving Google Translate's DOM edits.

const CartItem = memo(function CartItem({
	item,
	index,
	onRemove,
	onDuplicate,
}: {
	item: OrderDrink;
	index: number;
	onRemove: (i: number) => void;
	onDuplicate: (i: number) => void;
}) {
	const toppingNames = Object.entries(item.toppings)
		.filter(([, sel]) => sel)
		.map(([id]) => TOPPINGS.find((t) => t.toppingId === id)?.displayName)
		.filter(Boolean);

	return (
		<div className="flex items-start gap-2 bg-muted border-2 border-border rounded-xl p-3">
			<div className="flex-1 min-w-0">
				<div className="font-medium text-foreground text-sm leading-tight">
					{item.displayName}
				</div>
				{toppingNames.length > 0 && (
					<div className="text-xs text-muted-foreground mt-0.5">
						{toppingNames.join(", ")}
					</div>
				)}
				<div className="text-xs text-muted-foreground mt-0.5">
					{getCustomSummary(item)}
				</div>
				<div className="text-blue-700 dark:text-blue-400 font-semibold text-sm mt-1">
					{`$${item.cost.toFixed(2)}`}
				</div>
			</div>
			<div className="flex flex-col gap-1 shrink-0">
				<button
					onClick={() => onDuplicate(index)}
					className="p-1 rounded-lg text-muted-foreground hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950 focus:outline-none focus:ring-2 focus:ring-blue-400"
					aria-label={`Duplicate ${item.displayName}`}
				>
					<CopyIcon className="w-4 h-4" aria-hidden="true" />
				</button>
				<button
					onClick={() => onRemove(index)}
					className="p-1 rounded-lg text-muted-foreground hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950 focus:outline-none focus:ring-2 focus:ring-red-400"
					aria-label={`Remove ${item.displayName} from order`}
				>
					<XIcon className="w-4 h-4" aria-hidden="true" />
				</button>
			</div>
		</div>
	);
});

// ─── Component ────────────────────────────────────────────────────────────────

export default function CustomerKiosk({ drinks, customerName = "Customer" }: { drinks: DrinkDetails[]; customerName?: string }) {
	// Name entry
	const [nameDialogOpen, setNameDialogOpen] = useState(true);
	const [nameInput, setNameInput] = useState("");
	const [guestName, setGuestName] = useState("");

	// Cart
	const [cart, setCart] = useState<OrderDrink[]>([]);
	const [cartTotal, setCartTotal] = useState(0);
	const [cartAnnouncement, setCartAnnouncement] = useState("");

	// Drink customization drawer
	const [customizeOpen, setCustomizeOpen] = useState(false);
	const [selectedDrink, setSelectedDrink] = useState<DrinkDetails | null>(null);
	const [currToppings, setCurrToppings] = useState<{ [id: string]: boolean }>({});
	const [toppingCost, setToppingCost] = useState(0);
	const [currTemperature, setCurrTemperature] = useState("iced");
	const [currIceLevel, setCurrIceLevel] = useState("regular");
	const [currSugarLevel, setCurrSugarLevel] = useState("100%");
	const [currSize, setCurrSize] = useState("regular");
	const [sizeCost, setSizeCost] = useState(0);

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

	// Category tab
	const [activeCategory, setActiveCategory] = useState("All");

	// Chat widget
	const [chatOpen, setChatOpen] = useState(false);
	const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
	const [chatInput, setChatInput] = useState("");
	const [chatLoading, setChatLoading] = useState(false);
	const chatBottomRef = useRef<HTMLDivElement>(null);
	const customizeTitleRef = useRef<HTMLHeadingElement>(null);
	const wheelTitleRef = useRef<HTMLHeadingElement>(null);
	const checkoutTitleRef = useRef<HTMLHeadingElement>(null);
	const prevFocusRef = useRef<HTMLElement | null>(null);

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
	const discountedTotal = Math.max(0, cartTotal * (1 - discountPercent) - freeToppingDiscount);
	const displayName = guestName || customerName;

	// Auto-scroll chat to bottom on new messages
	// biome-ignore lint/correctness/useExhaustiveDependencies: scroll on message change
	useEffect(() => {
		chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
	}, [chatMessages]);

	// When dialogs/drawers open, move keyboard + screen-reader focus into them.
	// shadcn auto-focuses the close button, but Narrator reads the focused
	// element best when it's the title heading.
	useEffect(() => {
		if (!customizeOpen) return;
		const id = setTimeout(() => customizeTitleRef.current?.focus(), 100);
		return () => clearTimeout(id);
	}, [customizeOpen]);
	useEffect(() => {
		if (!wheelOpen) return;
		const id = setTimeout(() => wheelTitleRef.current?.focus(), 100);
		return () => clearTimeout(id);
	}, [wheelOpen]);
	useEffect(() => {
		if (!checkoutOpen) return;
		const id = setTimeout(() => checkoutTitleRef.current?.focus(), 100);
		return () => clearTimeout(id);
	}, [checkoutOpen]);

	// Sync <html lang> with the active Google Translate target so screen readers
	// switch to the matching pronunciation/voice rules.
	useEffect(() => {
		const syncLang = () => {
			const match = document.cookie.match(/googtrans=\/[a-z-]+\/([a-z-]+)/i);
			const lang = match?.[1] ?? "en";
			if (document.documentElement.lang !== lang) {
				document.documentElement.lang = lang;
			}
		};
		syncLang();
		const id = setInterval(syncLang, 1500);
		return () => clearInterval(id);
	}, []);

	// Find the Google Translate combo select, searching same-origin iframes as a
	// fallback because some GT configurations render the toolbar inside an iframe.
	function findGTSelect() {
		const direct = document.querySelector<HTMLSelectElement>(".goog-te-combo");
		if (direct) return direct;
		for (const frame of Array.from(document.querySelectorAll("iframe"))) {
			try {
				const found = frame.contentDocument?.querySelector<HTMLSelectElement>(".goog-te-combo");
				if (found) return found;
			} catch { /* cross-origin iframe — skip */ }
		}
		return null;
	}

	// Switch GT to "en" then back to the active language, forcing a full DOM
	// re-scan. The inner delay must be long enough for GT to fully revert all
	// <font> wrappers before we switch back, otherwise the second event is a
	// no-op and the new content stays English. 350ms is the minimum that
	// reliably works on slower connections.
	function retranslate(delay = 100) {
		const allTimers: ReturnType<typeof setTimeout>[] = [];
		let savedLang = "";
		let togglePhase: "idle" | "switched-to-en" = "idle";
		const restore = () => {
			if (togglePhase !== "switched-to-en" || !savedLang) return;
			document.cookie = `googtrans=/en/${savedLang}; path=/`;
			const sel = findGTSelect();
			if (sel) {
				sel.value = savedLang;
				sel.dispatchEvent(new Event("change", { bubbles: true }));
			}
			togglePhase = "idle";
		};
		allTimers.push(
			setTimeout(() => {
				const select = findGTSelect();
				let lang = select?.value ?? "";
				if (!lang || lang === "en") {
					const match = document.cookie.match(/googtrans=\/[a-z-]+\/([a-z-]+)/i);
					lang = match?.[1] ?? "";
				}
				if (!lang || lang === "en") return;
				savedLang = lang;
				document.cookie = `googtrans=/en/en; path=/`;
				if (select) {
					select.value = "en";
					select.dispatchEvent(new Event("change", { bubbles: true }));
				}
				togglePhase = "switched-to-en";
				allTimers.push(
					setTimeout(() => {
						restore();
					}, 350)
				);
			}, delay)
		);
		return () => {
			allTimers.forEach(clearTimeout);
			// If cleanup runs after we've toggled to English but before the
			// restore timer fires, restore synchronously so the page doesn't
			// get stuck in English.
			restore();
		};
	}

	// biome-ignore lint/correctness/useExhaustiveDependencies: retranslate is stable
	useEffect(() => {
		// customizeOpen drawer has only static topping names that GT translates
		// naturally on first open — toggling here just causes a visible flicker
		// back to English while the drawer animates in.
		if (nameDialogOpen || checkoutOpen) {
			return retranslate(400);
		}
	}, [nameDialogOpen, checkoutOpen]);

	// Wheel dialog: retranslate when it opens. Multiple attempts at increasing
	// delays because the dialog animation (100ms) and GT's full revert cycle
	// (350ms inner delay) mean early calls can race. Later calls catch slow networks.
	// biome-ignore lint/correctness/useExhaustiveDependencies: retranslate is stable
	useEffect(() => {
		if (!wheelOpen) return;
		// One call after dialog mounts, one fallback for slow networks.
		// Spaced > one full cycle (~500ms) apart so they don't overlap.
		const cleanups = [retranslate(150), retranslate(1200)];
		return () => cleanups.forEach((fn) => fn?.());
	}, [wheelOpen]);

	// Retranslate when spin stops so newly-revealed result text gets translated.
	// biome-ignore lint/correctness/useExhaustiveDependencies: retranslate is stable
	useEffect(() => {
		if (spinning) return;
		return retranslate(150);
	}, [spinning]);

	// Retranslate when wheel result is revealed.
	// biome-ignore lint/correctness/useExhaustiveDependencies: retranslate is stable
	useEffect(() => {
		if (!hasSpun && !wheelResult) return;
		const cleanups = [retranslate(100), retranslate(500), retranslate(1100)];
		return () => cleanups.forEach((fn) => fn?.());
	}, [wheelResult, hasSpun]);

	// Cart: retranslate at multiple delays so newly-added item names and toppings
	// are translated even if the DOM update finishes after the first attempt.
	// Start at 100ms (DOM is ready after useEffect) and stagger to cover slow GT.
	// biome-ignore lint/correctness/useExhaustiveDependencies: retranslate is stable
	useEffect(() => {
		if (cart.length === 0) return;
		const cleanups = [retranslate(150), retranslate(1200)];
		return () => cleanups.forEach((fn) => fn?.());
	}, [cart]);

	// Cart sidebar discount badges ("Free topping applied!", "X% off") appear
	// when the wheel result lands. These state changes do not touch `cart`,
	// so the cart effect above misses them. Stagger calls long enough to cover
	// the wheel-close → cart-sidebar-render path on slow GT loads.
	// biome-ignore lint/correctness/useExhaustiveDependencies: retranslate is stable
	useEffect(() => {
		if (!hasFreeTopping && discountPercent === 0) return;
		const cleanups = [retranslate(150), retranslate(1200)];
		return () => cleanups.forEach((fn) => fn?.());
	}, [hasFreeTopping, discountPercent]);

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
		setCurrTemperature("iced");
		setCurrIceLevel("regular");
		setCurrSugarLevel("100%");
		setCurrSize("regular");
		setSizeCost(0);
		setCustomizeOpen(true);
	}

	function addToCart() {
		if (!selectedDrink) return;
		const totalItemCost = selectedDrink.cost + toppingCost + sizeCost;
		const newCount = cart.length + 1;
		setCart((prev) => [
			...prev,
			{
				...selectedDrink,
				cost: totalItemCost,
				toppings: { ...currToppings },
				size: currSize,
				temperature: currTemperature,
				iceLevel: currIceLevel,
				sugarLevel: currSugarLevel,
			},
		]);
		setCartTotal((prev) => prev + totalItemCost);
		setCartAnnouncement(
			`${selectedDrink.displayName} added to your order. ${newCount} item${newCount !== 1 ? "s" : ""} in your order.`
		);
		setCustomizeOpen(false);
		setCurrToppings({});
		setToppingCost(0);
		setCurrTemperature("iced");
		setCurrIceLevel("regular");
		setCurrSugarLevel("100%");
		setCurrSize("regular");
		setSizeCost(0);
	}

	const removeFromCart = useCallback((index: number) => {
		setCart((prev) => {
			const item = prev[index];
			if (item) {
				setCartTotal((t) => t - item.cost);
				const newCount = prev.length - 1;
				setCartAnnouncement(
					`${item.displayName} removed from your order. ${newCount} item${newCount !== 1 ? "s" : ""} in your order.`
				);
			}
			return prev.toSpliced(index, 1);
		});
	}, []);

	const duplicateInCart = useCallback((index: number) => {
		setCart((prev) => {
			const item = prev[index];
			if (!item) return prev;
			setCartTotal((t) => t + item.cost);
			const newCount = prev.length + 1;
			setCartAnnouncement(
				`${item.displayName} duplicated. ${newCount} item${newCount !== 1 ? "s" : ""} in your order.`
			);
			return [...prev, { ...item, toppings: { ...item.toppings } }];
		});
	}, []);

	// ── Wheel actions ───────────────────────────────────────────────────────

	function openWheel() {
		// Do NOT reset hasSpun/wheelResult here — preserve the spin across
		// back-button navigation. Full reset only happens in startNewOrder().
		setWheelOpen(true);
	}

	function handleSpin() {
		if (spinning || hasSpun) return;
		setSpinning(true);

		const idx = Math.floor(Math.random() * SEG_COUNT);
		// Pointer is fixed at top; rotating CW by R degrees brings the original angle
		// (360 - R) % 360 under the pointer, so we need finalRotation % 360 = (360 - midAngle) % 360.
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
		const orderId = v4();

		try {
			// 1. Insert the order row first — transactions and connectors have a FK on orders.id.
			const orderRes = await fetch("/api/data?table=orders", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					id: orderId,
					name: displayName,
					status: "Preparing - Customer Kiosk",
				}),
			});
			if (!orderRes.ok) throw new Error("Failed to create order.");

			// 2. Insert the transaction (FK child of order).
			const txRes = await fetch("/api/data?table=transactions", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					id: v4(),
					orderid: orderId,
					name: displayName,
					date: new Date().toISOString(),
					cost: discountedTotal,
					tip: 0,
					employeeid: 0,
				}),
			});
			if (!txRes.ok) throw new Error("Failed to create transaction.");

			// 3. Insert order-item connectors in parallel.
			const connectorResults = await Promise.all(
				cart.map((drink) => {
					const connector: { [key: string]: unknown } = {
						id: v4(),
						orderid: orderId,
						menuitemid: drink.drinkId,
						size: drink.size,
						temperature: drink.temperature,
						ice_level: drink.iceLevel,
						sugar_level: drink.sugarLevel,
					};
					for (const [k, v] of Object.entries(drink.toppings)) {
						if (v) connector[k] = true;
					}
					return fetch("/api/data?table=order_menu_item_connector", {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify(connector),
					});
				})
			);
			for (const res of connectorResults) {
				if (!res.ok) throw new Error("Failed to create order item connector.");
			}

			// 4. Log inventory usage and decrement stock.
			const invRes = await fetch("/api/inventory-usage", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ menuItemIds: cart.map((d) => d.drinkId) }),
			});
			if (!invRes.ok) throw new Error("Failed to log inventory usage.");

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
		// Re-open name dialog for the next customer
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

	// ── Keyboard navigation helpers ─────────────────────────────────────────

	function handleTabClick() {
		const startEl = prevFocusRef.current;
		prevFocusRef.current = null;
		const focusable = Array.from(document.querySelectorAll<HTMLElement>(
			'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
		)).filter((el) => el.offsetParent !== null);
		const idx = startEl ? focusable.indexOf(startEl) : -1;
		focusable[(idx + 1) % focusable.length]?.focus();
	}

	function handleEnterClick() {
		const target = prevFocusRef.current;
		prevFocusRef.current = null;
		if (!target) return;
		target.click();
		target.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
	}

	// ── Render ──────────────────────────────────────────────────────────────

	return (
		<div className="flex flex-col h-full overflow-hidden bg-background w-screen">
			{/* Skip link — only visible when focused */}
			<a
				href="#kiosk-menu"
				className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-blue-700 focus:text-white focus:rounded-lg focus:outline focus:outline-3 focus:outline-amber-400"
			>
				Skip to menu
			</a>

			{/* Page heading — visually hidden but read by screen readers */}
			<h1 className="sr-only">Boba kiosk — order your drink</h1>

			{/* Cart change announcements for screen readers */}
			<div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
				{cartAnnouncement}
			</div>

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
							maxLength={30}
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

			{/* Header */}
			<header className="bg-blue-900 text-white flex items-center justify-between px-8 py-4 shadow-md shrink-0">
				<span className="text-2xl font-semibold tracking-tight text-white truncate max-w-xs">
					Welcome, <span translate="no">{displayName}</span>
				</span>
				<div className="flex items-center gap-4">
					<TranslateWidget />
					<button
						type="button"
						onClick={() => retranslate(0)}
						translate="no"
						aria-label="Refresh translation for items added to your order"
						className="flex items-center gap-1 px-3 py-1.5 rounded-lg border-2 border-white bg-blue-700 hover:bg-blue-600 text-white text-sm font-semibold focus:outline-none focus:ring-3 focus:ring-amber-400 focus:ring-offset-2 focus:ring-offset-blue-900"
					>
						<RefreshCwIcon className="w-4 h-4" aria-hidden="true" />
						<span>Refresh</span>
					</button>
					<button
						type="button"
						onClick={() => fetch("/api/narrator", { method: "POST" })}
						translate="no"
						aria-label="Toggle screen reader"
						className="flex items-center gap-1 px-3 py-1.5 rounded-lg border-2 border-white bg-blue-700 hover:bg-blue-600 text-white text-sm font-semibold focus:outline-none focus:ring-3 focus:ring-amber-400 focus:ring-offset-2 focus:ring-offset-blue-900"
					>
						<Volume2Icon className="w-4 h-4" aria-hidden="true" />
						<span>Screen Reader</span>
					</button>
					<button
						type="button"
						onPointerDown={() => { prevFocusRef.current = document.activeElement as HTMLElement; }}
						onClick={handleTabClick}
						translate="no"
						aria-label="Move focus to next item (Tab)"
						className="flex items-center gap-1 px-3 py-1.5 rounded-lg border-2 border-white bg-blue-700 hover:bg-blue-600 text-white text-sm font-semibold focus:outline-none focus:ring-3 focus:ring-amber-400 focus:ring-offset-2 focus:ring-offset-blue-900"
					>
						<span aria-hidden="true">⇥</span>
						<span>Tab</span>
					</button>
					<button
						type="button"
						onPointerDown={() => { prevFocusRef.current = document.activeElement as HTMLElement; }}
						onClick={handleEnterClick}
						translate="no"
						aria-label="Activate focused item (Enter)"
						className="flex items-center gap-1 px-3 py-1.5 rounded-lg border-2 border-white bg-blue-700 hover:bg-blue-600 text-white text-sm font-semibold focus:outline-none focus:ring-3 focus:ring-amber-400 focus:ring-offset-2 focus:ring-offset-blue-900"
					>
						<span aria-hidden="true">↵</span>
						<span>Enter</span>
					</button>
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

			{/* Weather Bar */}
			<WeatherBar />

			{/* Main area */}
			<div className="flex flex-1 overflow-hidden bg-background">
				{/* Menu grid */}
				<main id="kiosk-menu" className="flex-1 overflow-y-auto p-6 bg-background" aria-label="Menu">
					<h2 className="text-2xl font-semibold text-foreground mb-4">Our Menu</h2>
					{drinks.length === 0 ? (
						<p className="text-center text-muted-foreground text-xl mt-20">
							Menu is loading — please ask a team member for assistance.
						</p>
					) : (
						<>
							{/* Category tabs */}
							<div className="flex flex-wrap gap-2 mb-5" role="tablist" aria-label="Drink categories">
								{["All", ...Array.from(new Set(drinks.map((d) => d.category))).sort()].map((cat) => (
									<button
										key={cat}
										type="button"
										role="tab"
										aria-selected={activeCategory === cat}
										onClick={() => setActiveCategory(cat)}
										className={`px-4 py-2 rounded-full text-sm font-semibold border-2 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-400 ${
											activeCategory === cat
												? "bg-blue-700 text-white border-blue-700"
												: "bg-background text-foreground border-border hover:bg-muted"
										}`}
									>
										{cat}
									</button>
								))}
							</div>

							<div className="grid grid-cols-2 lg:grid-cols-3 gap-4" role="tabpanel">
								{drinks
									.filter((d) => activeCategory === "All" || d.category === activeCategory)
									.sort((drink1, drink2) => {
										if (drink1.featured && !drink2.featured) return -1;
										if (!drink1.featured && drink2.featured) return 1;
										return 0;
									})
									.map((drink) => (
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
											<span className="inline-flex justify-between w-full items-end">
												<span className="text-blue-700 dark:text-blue-400 font-bold text-xl">
													{`$${drink.cost.toFixed(2)}`}
												</span>
												{drink.featured && <Badge className="ml-auto" variant="default">Featured</Badge>}
												<Badge className={drink.featured ? "ml-2" : "ml-auto"} variant="secondary">{drink.category}</Badge>
											</span>

										</Button>
									))}
							</div>
						</>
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
							cart.map((item, i) => (
								<CartItem key={i} item={item} index={i} onRemove={removeFromCart} onDuplicate={duplicateInCart} />
							))
						)}
					</div>

					{/* Cart footer */}
					<div className="px-4 py-4 border-t border-border bg-muted flex flex-col gap-3 shrink-0">
						{discountPercent > 0 && (
							<div className="flex justify-between items-center text-sm">
								<span className="text-muted-foreground line-through">{`$${cartTotal.toFixed(2)}`}</span>
								<Badge className="bg-green-100 text-green-800 border border-green-300 dark:bg-green-900 dark:text-green-200 dark:border-green-700 px-2">
									{`${Math.round(discountPercent * 100)}% off`}
								</Badge>
							</div>
						)}
						{hasFreeTopping && (
							<Badge className="bg-violet-100 text-violet-800 border border-violet-300 dark:bg-violet-900 dark:text-violet-200 dark:border-violet-700 text-center justify-center py-1">
								Free topping applied!
							</Badge>
						)}
						<div className="flex justify-between items-center font-bold text-lg text-foreground">
							<span>Total</span>
							<span>{`$${discountedTotal.toFixed(2)}`}</span>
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
					if (!open) {
						setCurrToppings({});
						setToppingCost(0);
						setCurrTemperature("iced");
						setCurrIceLevel("regular");
						setCurrSugarLevel("100%");
						setCurrSize("regular");
						setSizeCost(0);
					}
					setCustomizeOpen(open);
				}}
			>
				<DrawerContent className="flex flex-col max-h-[90vh]">
					<DrawerHeader className="shrink-0">
						<DrawerTitle ref={customizeTitleRef} tabIndex={-1} className="text-2xl outline-none">{selectedDrink?.displayName}</DrawerTitle>
						<DrawerDescription className="text-xl font-semibold text-blue-700">
							{`$${((selectedDrink?.cost ?? 0) + toppingCost + sizeCost).toFixed(2)}`}
						</DrawerDescription>
						<div className="flex gap-2 justify-end mt-1">
							<button
								type="button"
								onPointerDown={() => { prevFocusRef.current = document.activeElement as HTMLElement; }}
								onClick={handleTabClick}
								translate="no"
								aria-label="Move focus to next item (Tab)"
								className="flex items-center gap-1 px-3 py-1.5 rounded-lg border-2 border-blue-700 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold focus:outline-none focus:ring-3 focus:ring-amber-400 focus:ring-offset-2"
							>
								<span aria-hidden="true">⇥</span>
								<span>Tab</span>
							</button>
							<button
								type="button"
								onPointerDown={() => { prevFocusRef.current = document.activeElement as HTMLElement; }}
								onClick={handleEnterClick}
								translate="no"
								aria-label="Activate focused item (Enter)"
								className="flex items-center gap-1 px-3 py-1.5 rounded-lg border-2 border-blue-700 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold focus:outline-none focus:ring-3 focus:ring-amber-400 focus:ring-offset-2"
							>
								<span aria-hidden="true">↵</span>
								<span>Enter</span>
							</button>
						</div>
					</DrawerHeader>

					{/* Scrollable toppings — constrained so footer is always visible */}
					<div className="px-4 overflow-y-auto flex-1 pb-2">
						{/* Drink customizations */}
						<fieldset className="border-0 p-0 m-0 mt-5">
							<legend className="text-base text-gray-600 mb-3 font-medium">
								Customize your drink:
							</legend>
							<div className="flex flex-col gap-4">
								<OptionGroup
									label="Size"
									options={SIZES}
									value={currSize}
									onChange={(v) => {
										setCurrSize(v);
										setSizeCost(SIZE_EXTRA_COST[v] ?? 0);
									}}
								/>
								<OptionGroup
									label="Temperature"
									options={TEMPERATURES}
									value={currTemperature}
									onChange={(v) => {
										setCurrTemperature(v);
										setCurrIceLevel(v === "hot" ? "none" : "regular");
									}}
								/>
								{currTemperature === "iced" && (
									<OptionGroup
										label="Ice Level"
										options={ICE_LEVELS}
										value={currIceLevel}
										onChange={setCurrIceLevel}
									/>
								)}
								<OptionGroup
									label="Sugar Level"
									options={SUGAR_LEVELS}
									value={currSugarLevel}
									onChange={setCurrSugarLevel}
								/>
							</div>
						</fieldset>

						<fieldset className="border-0 p-0 m-0">
							<legend className="text-base text-gray-600 mb-3 font-medium">
								Choose your toppings (optional):
							</legend>
							<div className="grid grid-cols-3 sm:grid-cols-4 gap-3" role="group">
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
											{`+$${topping.price.toFixed(2)}`}
										</span>
									</Toggle>
								))}
							</div>
						</fieldset>

						{/* Live total announcement for screen readers */}
						<div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
							{customizeOpen && selectedDrink
								? `Current total: $${((selectedDrink.cost ?? 0) + toppingCost).toFixed(2)}`
								: ""}
						</div>
					</div>

					<DrawerFooter className="shrink-0">
						<Button
							size="lg"
							className="py-6 text-lg bg-blue-700 hover:bg-blue-800 text-white rounded-xl boarder-0 w-full"
							onClick={addToCart}
							aria-label={`Add ${selectedDrink?.displayName} to order for $${((selectedDrink?.cost ?? 0) + toppingCost + sizeCost).toFixed(2)}`}
						>
							{`Add to Order — $${((selectedDrink?.cost ?? 0) + toppingCost + sizeCost).toFixed(2)}`}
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
						<DialogTitle ref={wheelTitleRef} tabIndex={-1} className="text-2xl font-bold text-center outline-none">
							Spin for a Discount!
						</DialogTitle>
						<DialogDescription className="text-center text-base">
							Spin the wheel for a chance to save on your order. One spin per checkout!
						</DialogDescription>
					</DialogHeader>

					<div className="flex justify-center gap-2">
						<button
							type="button"
							onClick={() => retranslate(0)}
							aria-label="Refresh translation of wheel labels"
							className="flex items-center gap-1 px-3 py-1.5 rounded-lg border-2 border-blue-700 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold focus:outline-none focus:ring-3 focus:ring-amber-400 focus:ring-offset-2"
						>
							<RefreshCwIcon className="w-4 h-4" aria-hidden="true" />
							<span>Refresh translation</span>
						</button>
						<button
							type="button"
							onPointerDown={() => { prevFocusRef.current = document.activeElement as HTMLElement; }}
							onClick={handleTabClick}
							translate="no"
							aria-label="Move focus to next item (Tab)"
							className="flex items-center gap-1 px-3 py-1.5 rounded-lg border-2 border-blue-700 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold focus:outline-none focus:ring-3 focus:ring-amber-400 focus:ring-offset-2"
						>
							<span aria-hidden="true">⇥</span>
							<span>Tab</span>
						</button>
						<button
							type="button"
							onPointerDown={() => { prevFocusRef.current = document.activeElement as HTMLElement; }}
							onClick={handleEnterClick}
							translate="no"
							aria-label="Activate focused item (Enter)"
							className="flex items-center gap-1 px-3 py-1.5 rounded-lg border-2 border-blue-700 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold focus:outline-none focus:ring-3 focus:ring-amber-400 focus:ring-offset-2"
						>
							<span aria-hidden="true">↵</span>
							<span>Enter</span>
						</button>
					</div>

					{/* Wheel */}
					<div className="relative flex justify-center items-center my-2">
						<div
							className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1 z-10 text-3xl leading-none text-blue-800"
							aria-hidden="true"
						>
							▼
						</div>
						{/* Rotating container holds both the SVG shapes and the HTML labels so they spin together */}
						<div
							style={{
								position: "relative",
								width: 280,
								height: 280,
								transform: `rotate(${rotation}deg)`,
								transition: spinning
									? "transform 4s cubic-bezier(0.17, 0.67, 0.12, 0.99)"
									: "none",
							}}
						>
							{/* SVG for wheel segment shapes only — translate="no" keeps Google Translate away from SVG internals */}
							<div translate="no" style={{ position: "absolute", top: 0, left: 0 }}>
							<svg
								viewBox="0 0 300 300"
								width={280}
								height={280}
								aria-hidden="true"
							>
								{WHEEL_SEGMENTS.map((seg, i) => (
									<path
										key={i}
										d={segmentPath(CX, CY, R, i * SEG_ANGLE, (i + 1) * SEG_ANGLE)}
										fill={seg.color}
										stroke="white"
										strokeWidth="2"
									/>
								))}
								<circle cx={CX} cy={CY} r={18} fill="white" stroke="#d1d5db" strokeWidth="2" />
							</svg>
							</div>
							{/* HTML labels — React sets innerHTML once and never touches it again,
							    so Google Translate can freely modify the text nodes */}
							{WHEEL_SEGMENTS.map((seg, i) => {
								const midDeg = i * SEG_ANGLE + SEG_ANGLE / 2;
								const labelPos = polarToCartesian(CX, CY, R_LABEL, midDeg);
								return (
									<div
										key={i}
										translate="yes"
										style={{
											position: "absolute",
											left: `${(labelPos.x / 300) * 100}%`,
											top: `${(labelPos.y / 300) * 100}%`,
											transform: `translate(-50%, -50%) rotate(${midDeg}deg)`,
											fontSize: "10px",
											fontWeight: "bold",
											color: "#1f2937",
											textAlign: "center",
											lineHeight: 1.2,
											pointerEvents: "none",
											width: "48px",
										}}
									>
										{seg.label.split(" ").map((word, wi) => (
											<div key={wi}>{word}</div>
										))}
									</div>
								);
							})}
						</div>
					</div>

					{/* Screen-reader result announcement */}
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
							<span>{wheelResult.freeTopping
								? "Free topping — applied to your order!"
								: wheelResult.discount > 0
									? `You got ${Math.round(wheelResult.discount * 100)}% off your order!`
									: "Better luck next time — no discount this spin."}
							</span>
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
								{spinning ? <Spinner data-icon="inline-end" /> : <span>Spin!</span>}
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
						<div className="flex items-start justify-between gap-2">
							<div className="flex-1">
								<DialogTitle ref={checkoutTitleRef} tabIndex={-1} className="text-2xl outline-none">
									<span>{orderDone ? "Order Placed!" : "Review Your Order"}</span>
								</DialogTitle>
								<DialogDescription>
									<span>{orderDone
										? "Your order has been sent to the kitchen. Thank you!"
										: "Confirm your items below, then place your order."}
									</span>
								</DialogDescription>
							</div>
							<div className="flex gap-2 shrink-0">
								<button
									type="button"
									onPointerDown={() => { prevFocusRef.current = document.activeElement as HTMLElement; }}
									onClick={handleTabClick}
									translate="no"
									aria-label="Move focus to next item (Tab)"
									className="flex items-center gap-1 px-3 py-1.5 rounded-lg border-2 border-blue-700 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold focus:outline-none focus:ring-3 focus:ring-amber-400 focus:ring-offset-2"
								>
									<span aria-hidden="true">⇥</span>
									<span>Tab</span>
								</button>
								<button
									type="button"
									onPointerDown={() => { prevFocusRef.current = document.activeElement as HTMLElement; }}
									onClick={handleEnterClick}
									translate="no"
									aria-label="Activate focused item (Enter)"
									className="flex items-center gap-1 px-3 py-1.5 rounded-lg border-2 border-blue-700 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold focus:outline-none focus:ring-3 focus:ring-amber-400 focus:ring-offset-2"
								>
									<span aria-hidden="true">↵</span>
									<span>Enter</span>
								</button>
							</div>
						</div>
					</DialogHeader>

					{/* Success state — kept in DOM always, shown via CSS to avoid removeChild errors when Google Translate is active */}
					<div className="flex flex-col gap-4 py-4" style={{display: orderDone ? undefined : 'none'}}>
						<div role="status" aria-live="assertive" aria-atomic="true" className="sr-only">
							{orderDone ? "Order placed. Please wait for your name to be called." : ""}
						</div>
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
					{/* Review state — kept in DOM always, hidden when done */}
					<div className="flex flex-col gap-4 py-2" style={{display: orderDone ? 'none' : undefined}}>
						{/* Order summary */}
						<div className="flex flex-col gap-1.5 max-h-48 overflow-y-auto">
							{cart.map((item, i) => (
								<div key={i} className="flex justify-between items-start text-sm border border-border rounded-lg px-3 py-2 bg-muted">
									<div className="flex flex-col">
										<span className="text-foreground font-medium">{item.displayName}</span>
										<span className="text-xs text-muted-foreground">{getCustomSummary(item)}</span>
									</div>
									<span className="font-bold text-muted-foreground shrink-0 ml-2">{`$${item.cost.toFixed(2)}`}</span>
								</div>
							))}
							<div className="border-t border-border pt-2 mt-1 flex flex-col gap-1">
								{discountPercent > 0 && (
									<div className="flex justify-between text-sm text-green-600 dark:text-green-400 font-medium">
										<span>{`Discount (${Math.round(discountPercent * 100)}% off)`}</span>
										<span>{`-$${(cartTotal - discountedTotal).toFixed(2)}`}</span>
									</div>
								)}
								{hasFreeTopping && freeToppingDiscount > 0 && (
									<div className="flex justify-between text-sm text-violet-600 dark:text-violet-400 font-medium">
										<span>Free Topping</span>
										<span>{`-$${freeToppingDiscount.toFixed(2)}`}</span>
									</div>
								)}
								<div className="flex justify-between font-bold text-base text-foreground mt-1">
									<span>Total</span>
									<span>{`$${discountedTotal.toFixed(2)}`}</span>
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
							{isSubmitting ? <Spinner data-icon="inline-end" /> : <span>Place Order</span>}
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
				</DialogContent>
			</Dialog>

			{/* ── Chat Widget ────────────────────────────────────────────────────── */}
			{!nameDialogOpen && (
				<>
					{/* Floating chat button */}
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

					{/* Chat panel */}
					{chatOpen && (
						<div
							role="dialog"
							aria-label="Glooby — menu assistant"
							aria-modal="false"
							className="fixed bottom-24 left-6 z-50 w-80 bg-background border border-border rounded-2xl shadow-2xl flex flex-col overflow-hidden"
							style={{ maxHeight: "60vh" }}
						>
							{/* Panel header */}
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

							{/* Messages */}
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

							{/* Input */}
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
