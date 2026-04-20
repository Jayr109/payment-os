"use client";

import { useState, useRef, useEffect } from "react";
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
}

interface WheelSegment {
	label: string;
	discount: number;
	color: string;
	freeTopping?: boolean;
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
	const displayName = guestName || customerName;

	// Auto-scroll chat to bottom on new messages
	// biome-ignore lint/correctness/useExhaustiveDependencies: scroll on message change
	useEffect(() => {
		chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
	}, [chatMessages]);

	// Re-trigger Google Translate whenever a dialog/drawer opens so dynamically
	// mounted portal content gets translated along with the rest of the page.
	useEffect(() => {
		if (nameDialogOpen || wheelOpen || checkoutOpen || customizeOpen) {
			const timer = setTimeout(() => {
				const select = document.querySelector<HTMLSelectElement>(".goog-te-combo");
				if (select && select.value && select.value !== "en") {
					select.dispatchEvent(new Event("change"));
				}
			}, 300);
			return () => clearTimeout(timer);
		}
	}, [nameDialogOpen, wheelOpen, checkoutOpen, customizeOpen, hasSpun, wheelResult]);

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

			{/* Header */}
			<header className="bg-blue-900 text-white flex items-center justify-between px-8 py-4 shadow-md shrink-0">
				<span className="text-2xl font-semibold tracking-tight text-white">
					{`Welcome, ${displayName}`}
				</span>
				<div
					className="flex items-center gap-2 text-blue-100"
					aria-label={`${cart.length} item${cart.length !== 1 ? "s" : ""} in your order`}
				>
					<ShoppingCartIcon className="w-6 h-6" aria-hidden="true" />
					<span className="text-xl font-semibold text-white">
						<span>{`${cart.length} item${cart.length !== 1 ? "s" : ""}`}</span>
					</span>
				</div>
			</header>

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
										{`$${drink.cost.toFixed(2)}`}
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
												{`$${item.cost.toFixed(2)}`}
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
					if (!open) { setCurrToppings({}); setToppingCost(0); }
					setCustomizeOpen(open);
				}}
			>
				<DrawerContent className="flex flex-col max-h-[90vh]">
					<DrawerHeader className="shrink-0">
						<DrawerTitle className="text-2xl">{selectedDrink?.displayName}</DrawerTitle>
						<DrawerDescription className="text-xl font-semibold text-blue-700">
							{`$${((selectedDrink?.cost ?? 0) + toppingCost).toFixed(2)}`}
						</DrawerDescription>
					</DrawerHeader>

					{/* Scrollable toppings — constrained so footer is always visible */}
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
										{`+$${topping.price.toFixed(2)}`}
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
							{`Add to Order — $${((selectedDrink?.cost ?? 0) + toppingCost).toFixed(2)}`}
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
							<svg
								viewBox="0 0 300 300"
								width={280}
								height={280}
								style={{ position: "absolute", top: 0, left: 0 }}
								aria-hidden="true"
								translate="no"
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
							{/* HTML labels — React sets innerHTML once and never touches it again,
							    so Google Translate can freely modify the text nodes */}
							{WHEEL_SEGMENTS.map((seg, i) => {
								const midDeg = i * SEG_ANGLE + SEG_ANGLE / 2;
								const labelPos = polarToCartesian(CX, CY, R_LABEL, midDeg);
								return (
									<div
										key={i}
										translate="yes"
										dangerouslySetInnerHTML={{
											__html: seg.label
												.split(" ")
												.map((line) => `<div>${line}</div>`)
												.join(""),
										}}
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
									/>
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
						<DialogTitle className="text-2xl">
							<span>{orderDone ? "Order Placed!" : "Review Your Order"}</span>
						</DialogTitle>
						<DialogDescription>
							<span>{orderDone
								? "Your order has been sent to the kitchen. Thank you!"
								: "Confirm your items below, then place your order."}
							</span>
						</DialogDescription>
					</DialogHeader>

					{/* Success state — kept in DOM always, shown via CSS to avoid removeChild errors when Google Translate is active */}
					<div className="flex flex-col gap-4 py-4" style={{display: orderDone ? undefined : 'none'}}>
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
								<div key={i} className="flex justify-between items-center text-sm border border-border rounded-lg px-3 py-2 bg-muted">
									<span className="text-foreground font-medium">{item.displayName}</span>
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
