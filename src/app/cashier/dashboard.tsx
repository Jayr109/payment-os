// TODO: Add suspense for dashboard to have a loading skeleton

"use client";

import {Item} from "@/components/ui/item";
import {Button} from "@/components/ui/button";
import {
	Drawer,
	DrawerClose,
	DrawerContent,
	DrawerDescription,
	DrawerFooter,
	DrawerHeader,
	DrawerTitle,
} from "@/components/ui/drawer"
import {
	Field, FieldError,
	FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"

import {useState} from "react";
import {VisuallyHidden} from "@radix-ui/react-visually-hidden";
import {Toggle} from "@/components/ui/toggle";
import {XIcon} from "lucide-react";
import {AspectRatio} from "@/components/ui/aspect-ratio";
import {v4} from "uuid";
import {Controller, useForm} from "react-hook-form";

import * as z from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {Spinner} from "@/components/ui/spinner";

export interface DrinkDetails {
	displayName: string,
	drinkId: number,
	cost: number,
}

interface ToppingDetails {
	displayName: string,
	toppingId: string,
	price: number,
}

export interface OrderDrink {
	displayName: string,
	drinkId: number,
	cost: number,
	toppings: {[key: string]: boolean},
	size: string,
	temperature: string,
	iceLevel: string,
	sugarLevel: string,
	specialRequests: string,
}

const drinkToppings: ToppingDetails[] = [
	{displayName: "Regular Pearls",        toppingId: "regularpearls",          price: 0.75},
	{displayName: "Lychee Jelly",          toppingId: "lycheejelly",             price: 0.75},
	{displayName: "Pudding",               toppingId: "pudding",                 price: 0.75},
	{displayName: "Ice Cream",             toppingId: "icecream",                price: 0.75},
	{displayName: "Mini Pearls",           toppingId: "minipearls",              price: 0.75},
	{displayName: "Aiyu Jelly",            toppingId: "aiyujelly",               price: 0.75},
	{displayName: "Creama",                toppingId: "creama",                  price: 1.25},
	{displayName: "Sub Creama",            toppingId: "subcreama",               price: 0.25},
	{displayName: "Crystal Boba",          toppingId: "crystalboba",             price: 1.00},
	{displayName: "Mango Popping Boba",    toppingId: "mangopoppingboba",        price: 1.00},
	{displayName: "Strawberry Popping Boba", toppingId: "strawberrypoppingboba", price: 1.00},
	{displayName: "Coffee Jelly",          toppingId: "coffeejelly",             price: 0.75},
	{displayName: "Honey Jelly",           toppingId: "honeyjelly",              price: 0.75},
	{displayName: "Peach Popping Boba",    toppingId: "peachpoppingboba",        price: 1.00},
	{displayName: "Fresh Milk",            toppingId: "freshmilk",               price: 0.50},
	{displayName: "Matcha Creama",         toppingId: "matchacreama",            price: 1.00},
];

const TEMPERATURES = [
	{ value: "iced", label: "Iced" },
	{ value: "hot",  label: "Hot"  },
];

const ICE_LEVELS = [
	{ value: "none",    label: "No Ice"    },
	{ value: "light",   label: "Light Ice" },
	{ value: "regular", label: "Regular"   },
	{ value: "extra",   label: "Extra Ice" },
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

const TAX_RATE = 0.0825;

function getCustomSummary(item: OrderDrink): string {
	const parts: string[] = [item.size === "large" ? "Large" : item.size === "small" ? "Small" : "Regular"];
	parts.push(item.temperature === "hot" ? "Hot" : "Iced");
	if (item.temperature !== "hot" && item.iceLevel !== "regular") {
		const labels: Record<string, string> = { none: "No Ice", light: "Light Ice", extra: "Extra Ice" };
		if (labels[item.iceLevel]) parts.push(labels[item.iceLevel]);
	}
	if (item.sugarLevel !== "100%") parts.push(`Sugar: ${item.sugarLevel}`);
	if (item.specialRequests) parts.push(item.specialRequests);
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
		<div className="flex flex-col gap-1.5">
			<span className="text-sm font-medium text-muted-foreground">{label}</span>
			<div className="flex flex-wrap gap-2">
				{options.map((opt) => (
					<button
						key={opt.value}
						type="button"
						onClick={() => onChange(opt.value)}
						aria-pressed={value === opt.value}
						className={`px-3 py-1.5 rounded-lg text-sm font-medium border-2 transition-colors focus:outline-none focus:ring-2 focus:ring-ring ${
							value === opt.value
								? "bg-primary text-primary-foreground border-primary"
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

const checkoutFormSchema = z.object({
	customerName: z
		.string()
		.min(3, "Customer name must be at least 3 charcaters.")
		.max(64, "Customer name must not exceed 64 characters."),
	tip: z
		.number({ error: "Tip must be a number." })
		.min(0, "Tip cannot be negative."),
})

async function pushDrinkConnectorToDB(drink: OrderDrink, orderId: string): Promise<boolean> {
	let connector: {[key: string]: any} = {
		id: v4(),
		orderid: orderId,
		menuitemid: drink.drinkId,
		size: drink.size,
		temperature: drink.temperature,
		ice_level: drink.iceLevel,
		sugar_level: drink.sugarLevel,
		special_requests: drink.specialRequests || null,
	};

	for (const topping in drink.toppings) {
		if (drink.toppings[topping]) {
			connector[topping] = true;
		}
	}

	const result = await fetch(
		"/api/data?table=order_menu_item_connector",
		{
			method: "POST",
			body: JSON.stringify(connector),
			headers: {
				"Content-Type": "application/json"
			}
		}
	);
	if (result.ok) {
		return true;
	} else {
		console.log("Received incorrect response when pushing drink connector.");
		console.log(result);
		return false;
	}
}

async function pushOrderToDB(orderId: string, customerName: string) {
	const order: {[key: string]: any} = {
		id: orderId,
		name: customerName,
		status: "Preparing - Sent from app",
	};

	const response = await fetch(
		"/api/data?table=orders",
		{
			method: "POST",
			body: JSON.stringify(order),
			headers: {
				"Content-Type": "application/json"
			}
		}
	);
	if (!response.ok) {
		throw new Error("Failed to push order to database.");
	}
}

async function pushTransactionToDB(orderId: string, customerName: string, cost: number, tip: number, employeeId: number) {
	// TODO: Date acts a bit strangely, uses a +5 timezone, need to fix
	const transaction: {[key: string]: any} = {
		id: v4(),
		orderid: orderId,
		name: customerName,
		date: new Date().toISOString(),
		cost: cost,
		tip: tip,
		employeeid: employeeId,
	};

	const response = await fetch(
		"/api/data?table=transactions",
		{
			method: "POST",
			body: JSON.stringify(transaction),
			headers: {
				"Content-Type": "application/json"
			}
		}
	);
	if (!response.ok) {
		throw new Error("Failed to push transaction to database.");
	}
}

export default function CashierDashboard({drinks, employeeId} : {drinks: DrinkDetails[], employeeId: number}) {
	// const drinks:DrinkDetails[] = [
	// 	{displayName: "Classic Black Tea", drinkId: 0, cost: 4.75},
	// 	{displayName: "Classic Green Tea", drinkId: 1, cost: 4.75},
	// 	{displayName: "Honey Black Tea", drinkId: 2, cost: 4.95},
	// 	{displayName: "Classic Milk Black Tea", drinkId: 3, cost: 5.20},
	// 	{displayName: "Classic Milk Oolong Tea", drinkId: 4, cost: 5.20},
	// 	{displayName: "Hokkaido Pearl Milk Tea", drinkId: 5, cost: 6.50},
	// 	{displayName: "Coffee Milk Tea with Coffee Jelly", drinkId: 6, cost: 4.75},
	// 	{displayName: "Mango Green Milk Tea", drinkId: 7, cost: 6.50},
	// 	{displayName: "Thai Milk Tea with Pearls", drinkId: 8, cost: 6.50},
	// 	{displayName: "Hawaii Fruit Tea with Aiyu Jelly", drinkId: 9, cost: 6.50},
	// 	{displayName: "Passion Fruit, Orange & Grapefruit Tea", drinkId: 10, cost: 6.50},
	// 	{displayName: "Winter Lemonade", drinkId: 11, cost: 6.50},
	// 	{displayName: "Mango & Passion Fruit Green Tea", drinkId: 12, cost: 6.50},
	// 	{displayName: "Oreo Ice Blended with Pearls", drinkId: 13, cost: 6.50},
	// 	{displayName: "Coffee Ice Blended with Ice Cream", drinkId: 14, cost: 6.50},
	// 	{displayName: "Strawberry Ice Blended with Lychee Jelly and Ice Cream", drinkId: 15, cost: 6.50},
	// ];

	const form = useForm<z.infer<typeof checkoutFormSchema>>({
		resolver: zodResolver(checkoutFormSchema),
		defaultValues: {
			customerName: "",
			tip: 0,
		},
	});
	
	const [drawerOpen, setDrawerOpen] = useState(false);

	const [checkoutDrawerOpen, setCheckoutDrawerOpen] = useState(false);

	const [drinkDetails, setDrinkDetails] = useState<DrinkDetails>();

	const [currDrinkToppings, setCurrDrinkToppings] = useState<{[key: string]: boolean}>({});
	const [currToppingCost, setCurrToppingCost] = useState<number>(0);
	const [currSize, setCurrSize] = useState("regular");
	const [currSizeCost, setCurrSizeCost] = useState(0);
	const [currTemperature, setCurrTemperature] = useState("iced");
	const [currIceLevel, setCurrIceLevel] = useState("regular");
	const [currSugarLevel, setCurrSugarLevel] = useState("100%");
	const [currSpecialRequests, setCurrSpecialRequests] = useState("");

	const [currDrinks, setCurrDrinks] = useState<OrderDrink[]>([]);

	const [currCost, setCurrCost] = useState<number>(0.00);

	const [isCheckoutLoading, setCheckoutLoading] = useState(false);


	async function onCheckoutFormSubmit(data: z.infer<typeof checkoutFormSchema>) {
		setCheckoutLoading(true);
		const customerName = data.customerName;
		const tip = data.tip ?? 0;
		const orderId = v4();

		try {
			// Insert the order row FIRST — transaction and connectors have a FK on orders.id,
			// so they must not run until the parent row is committed.
			await pushOrderToDB(orderId, customerName);

			// Now insert transaction and drink connectors in parallel.
			await Promise.all([
				pushTransactionToDB(orderId, customerName, currCost * (1 + TAX_RATE), tip, employeeId),
				...currDrinks.map((drink) => pushDrinkConnectorToDB(drink, orderId)),
			]);

			// Log inventory usage and decrement stock.
			const menuItemIds = currDrinks.map((d) => d.drinkId);
			await fetch("/api/inventory-usage", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ menuItemIds }),
			});

			setCurrCost(0);
			setCurrDrinks([]);
			setCheckoutDrawerOpen(false);
		} catch (e) {
			console.error("Checkout failed:", e);
		} finally {
			setCheckoutLoading(false);
		}
	}

	return (
		<div className="flex flex-row w-full shrink h-full overflow-y-auto">
			{/* Drink order drawer */}
			<Drawer open={drawerOpen} onOpenChange={(open) => {
				if (!open) {
					setCurrDrinkToppings({});
					setCurrToppingCost(0);
					setCurrSize("regular");
					setCurrSizeCost(0);
					setCurrTemperature("iced");
					setCurrIceLevel("regular");
					setCurrSugarLevel("100%");
					setCurrSpecialRequests("");
				}
				setDrawerOpen(open);
			}}>
				<DrawerContent className="flex flex-col max-h-[90vh]">
					<DrawerHeader>
						<DrawerTitle>{drinkDetails?.displayName}</DrawerTitle>
						<DrawerDescription>${((drinkDetails?.cost ?? 0) + currToppingCost + currSizeCost).toFixed(2)}</DrawerDescription>
					</DrawerHeader>
					<div className="overflow-y-auto flex-1 flex flex-col gap-4 px-4 pb-4">
					{/* Drink customizations */}
					<div className="flex flex-col gap-4">
						<OptionGroup
							label="Size"
							options={SIZES}
							value={currSize}
							onChange={(v) => {
								setCurrSize(v);
								setCurrSizeCost(SIZE_EXTRA_COST[v] ?? 0);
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
						<div className="flex flex-col gap-1.5">
							<span className="text-sm font-medium text-muted-foreground">Special Requests</span>
							<Input
								type="text"
								placeholder="e.g. extra hot, oat milk, less sweet…"
								value={currSpecialRequests}
								onChange={(e) => setCurrSpecialRequests(e.target.value)}
							/>
						</div>
					</div>

					<div className="grid grid-cols-4 gap-4">
						{
							drinkToppings.map((topping, index) => (
								<Toggle
									className="py-8 text-lg flex flex-col gap-1"
									variant="outline"
									key={index}
									onPressedChange={(pressed) => {
										currDrinkToppings[topping.toppingId] = pressed;
										setCurrDrinkToppings({...currDrinkToppings});
										setCurrToppingCost(prev => pressed ? prev + topping.price : prev - topping.price);
									}}
								>
									<span>{topping.displayName}</span>
									<span className="text-xs text-muted-foreground">+${topping.price.toFixed(2)}</span>
								</Toggle>
							))
						}
					</div>
					</div>

					<DrawerFooter>
						<Button
							size="lg"
							onClick={() => {
								const drinkCost = (drinkDetails?.cost ?? 0) + currToppingCost + currSizeCost;
								setCurrDrinks([...currDrinks, {
									drinkId: drinkDetails?.drinkId ?? 0,
									displayName: drinkDetails?.displayName ?? "",
									cost: drinkCost,
									toppings: {...currDrinkToppings},
									size: currSize,
									temperature: currTemperature,
									iceLevel: currIceLevel,
									sugarLevel: currSugarLevel,
									specialRequests: currSpecialRequests,
								}]);
								setCurrDrinkToppings({});
								setCurrToppingCost(0);
								setCurrSize("regular");
								setCurrSizeCost(0);
								setCurrTemperature("iced");
								setCurrIceLevel("regular");
								setCurrSugarLevel("100%");
								setCurrSpecialRequests("");
								setCurrCost(currCost + drinkCost);
								setDrawerOpen(false);
							}}
						>
							Confirm
						</Button>
						<DrawerClose asChild>
							<Button size="lg" variant="outline">Cancel</Button>
						</DrawerClose>
					</DrawerFooter>
				</DrawerContent>
			</Drawer>

			{/* Checkout Drawer */}
			<Drawer open={checkoutDrawerOpen} onOpenChange={setCheckoutDrawerOpen}>
				<DrawerContent className="px-4 gap-4">
					<DrawerHeader>
						<DrawerTitle>Checkout</DrawerTitle>
						<VisuallyHidden><DrawerDescription>Checkout menu.</DrawerDescription></VisuallyHidden>
					</DrawerHeader>
					<form id="checkout-form" onSubmit={form.handleSubmit(onCheckoutFormSubmit)}>
						<Controller
							name="customerName"
							control={form.control}
							render={({ field, fieldState }) => (
								<Field data-invalid={fieldState.invalid}>
									<FieldLabel htmlFor="input-field-customer-name">
										Customer Name
									</FieldLabel>
									<Input
										{...field}
										id="input-field-customer-name"
										type="text"
										placeholder="Customer name here..."
									/>
									{fieldState.invalid && (
										<FieldError errors={[fieldState.error]} />
									)}
								</Field>
							)}
						/>
						<Controller
							name="tip"
							control={form.control}
							render={({ field, fieldState }) => (
								<Field data-invalid={fieldState.invalid}>
									<FieldLabel htmlFor="input-field-tip">
										Tip ($)
									</FieldLabel>
									<Input
										{...field}
										id="input-field-tip"
										type="number"
										min="0"
										step="0.01"
										placeholder="0.00"
									/>
									{fieldState.invalid && (
										<FieldError errors={[fieldState.error]} />
									)}
								</Field>
							)}
						/>
					</form>
					<div className="flex flex-col gap-2 overflow-y-auto max-h-64">
						{currDrinks.map((drink, index) => {
							const selectedToppings = Object.entries(drink.toppings)
								.filter(([, selected]) => selected)
								.map(([id]) => drinkToppings.find(t => t.toppingId === id)?.displayName)
								.filter(Boolean);
							return (
								<Item variant="outline" key={index} className="flex flex-row items-start justify-between gap-2">
									<div className="flex flex-col gap-0.5">
										<span className="font-medium">{drink.displayName}</span>
										{selectedToppings.length > 0 && (
											<span className="text-xs text-muted-foreground">{selectedToppings.join(", ")}</span>
										)}
										<span className="text-xs text-muted-foreground">{getCustomSummary(drink)}</span>
									</div>
									<span className="text-sm font-medium shrink-0">${drink.cost.toFixed(2)}</span>
								</Item>
							);
						})}
						{currDrinks.length > 0 && (
							<div className="flex flex-col gap-1 px-2 pt-1 border-t">
								<div className="flex justify-between text-sm text-muted-foreground">
									<span>Subtotal</span>
									<span>${currCost.toFixed(2)}</span>
								</div>
								<div className="flex justify-between text-sm text-muted-foreground">
									<span>Tax (8.25%)</span>
									<span>${(currCost * TAX_RATE).toFixed(2)}</span>
								</div>
								<div className="flex justify-between font-semibold">
									<span>Total</span>
									<span>${(currCost * (1 + TAX_RATE)).toFixed(2)}</span>
								</div>
							</div>
						)}
					</div>
					<DrawerFooter>
						<Button
							size="lg"
							type="submit"
							form="checkout-form"
							disabled={isCheckoutLoading}
						>
							{isCheckoutLoading && <Spinner data-icon="inline-end"/>}
							<span>Checkout</span>
						</Button>
						<DrawerClose asChild>
							<Button size="lg" variant="outline">Back</Button>
						</DrawerClose>
					</DrawerFooter>
				</DrawerContent>
			</Drawer>

			{/* Page Content */}
			<div className="flex flex-col basis-64 py-4 px-4 gap-4 bg-card border-r">
				<Button variant="default" onClick={() => {setCheckoutDrawerOpen(true)}}>
					Checkout
				</Button>
			</div>
			<div className="grid grid-cols-4 px-4 py-4 gap-4 grow overflow-y-auto">
				{
					drinks.map((item, index) => (
						<Button className="aspect-square h-full w-full whitespace-normal" key={index}
						        onClick={() => {
							        setDrinkDetails(item);
							        setDrawerOpen(true);
						        }}
						>
							{item.displayName}
						</Button>
					))
				}
			</div>
			<div className="flex flex-col basis-64 lg:basis-96 py-4 px-4 gap-4 bg-card border-l">
				{
					currDrinks.map((item, index) => {
						const selectedToppings = Object.entries(item.toppings)
							.filter(([, sel]) => sel)
							.map(([id]) => drinkToppings.find((t) => t.toppingId === id)?.displayName)
							.filter(Boolean) as string[];
						const itemAriaLabel =
							selectedToppings.length > 0
								? `${item.displayName} with ${selectedToppings.join(", ")}, $${item.cost.toFixed(2)}`
								: `${item.displayName}, $${item.cost.toFixed(2)}`;
						return (
							<Item key={index} variant="outline" className="flex flex-row items-start" aria-label={itemAriaLabel}>
								<div className="flex flex-col gap-0.5 min-w-0 flex-1">
									<p className="font-medium leading-tight">{item.displayName}</p>
									{selectedToppings.length > 0 && (
										<p className="text-xs text-muted-foreground">
											{selectedToppings.join(", ")}
										</p>
									)}
									<p className="text-xs text-muted-foreground">{getCustomSummary(item)}</p>
									<p className="text-sm font-semibold">{`$${item.cost.toFixed(2)}`}</p>
								</div>
								<Button size="icon" variant="destructive" className="ml-auto shrink-0"
								        aria-label={`Remove ${item.displayName} from order`}
								        onClick={() => {
											setCurrCost(currCost - item.cost);
									        const newDrinks = currDrinks.toSpliced(index, 1);
									        setCurrDrinks(newDrinks);
								        }}
								>
									<XIcon aria-hidden="true"/>
								</Button>
							</Item>
						);
					})
				}
				<Item variant="outline" className="mt-auto flex flex-col gap-0.5">
					<div className="flex justify-between text-sm text-muted-foreground w-full">
						<span>Subtotal</span>
						<span>${currCost.toFixed(2)}</span>
					</div>
					<div className="flex justify-between text-sm text-muted-foreground w-full">
						<span>Tax (8.25%)</span>
						<span>${(currCost * TAX_RATE).toFixed(2)}</span>
					</div>
					<div className="flex justify-between font-semibold w-full">
						<span>Total</span>
						<span>${(currCost * (1 + TAX_RATE)).toFixed(2)}</span>
					</div>
				</Item>
			</div>
		</div>
	);
}