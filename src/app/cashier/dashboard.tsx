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
}

export interface OrderDrink {
	displayName: string,
	drinkId: number,
	cost: number,
	toppings: {[key: string]: boolean}
}

const drinkToppings: ToppingDetails[] = [
	{displayName: "Regular Pearls", toppingId: "regularpearls"},
	{displayName: "Lychee Jelly", toppingId: "lycheejelly"},
	{displayName: "Pudding", toppingId: "pudding"},
	{displayName: "Ice Cream", toppingId: "icecream"},
	{displayName: "Mini Pearls", toppingId: "minipearls"},
	{displayName: "Aiyu Jelly", toppingId: "aiyujelly"},
	{displayName: "Creama", toppingId: "creama"},
	{displayName: "Sub Creama", toppingId: "subcreama"},
	{displayName: "Crystal Boba", toppingId: "crystalboba"},
	{displayName: "Mango Popping Boba", toppingId: "mangopoppingboba"},
	{displayName: "Strawberry Popping Boba", toppingId: "strawberrypoppingboba"},
	{displayName: "Coffee Jelly", toppingId: "coffeejelly"},
	{displayName: "Honey Jelly", toppingId: "honeyjelly"},
	{displayName: "Peach Popping Boba", toppingId: "peachpoppingboba"},
	{displayName: "Fresh Milk", toppingId: "freshmilk"},
	{displayName: "Matcha Creama", toppingId: "matchacreama"},
];

const checkoutFormSchema = z.object({
	customerName: z
		.string()
		.min(3, "Customer name must be at least 3 charcaters.")
		.max(64, "Customer name must not exceed 64 characters."),
})

async function pushDrinkConnectorToDB(drink: OrderDrink, orderId: string): Promise<boolean> {
	let connector: {[key: string]: any} = {
		id: v4(),
		orderid: orderId,
		menuitemid: drink.drinkId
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
	let order: {[key: string]: any} = {
		id: orderId,
		name: customerName,
		status: "Preparing - Sent from app",
	};

	fetch(
		"/api/data?table=orders",
		{
			method: "POST",
			body: JSON.stringify(order),
			headers: {
				"Content-Type": "application/json"
			}
		}
	)
		.then(
			(response) => {
				if (!response.ok) {
					console.log(`Failed to push order to database.`);
					console.log(response);
				}
			},
			(error) => {console.log(error);},
		);
}

async function pushTransactionToDB(orderId: string, customerName: string, cost: number, tip: number, employeeId: number) {
	// TODO: Date acts a bit strangely, uses a +5 timezone, need to fix
	let transaction: {[key: string]: any} = {
		id: v4(),
		orderid: orderId,
		name: customerName,
		date: new Date().toISOString(),
		cost: cost,
		tip: tip,
		employeeid: employeeId,
	};

	fetch(
		"/api/data?table=transactions",
		{
			method: "POST",
			body: JSON.stringify(transaction),
			headers: {
				"Content-Type": "application/json"
			}
		}
	)
		.then(
			(response) => {
				if (!response.ok) {
					console.log(`Failed to push transaction to database.`);
					console.log(response);
				}
			},
			(error) => {console.log(error);},
		);
}

export default function CashierDashboard({drinks} : {drinks: DrinkDetails[]}) {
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
		},
	});
	
	const [drawerOpen, setDrawerOpen] = useState(false);

	const [checkoutDrawerOpen, setCheckoutDrawerOpen] = useState(false);

	const [drinkDetails, setDrinkDetails] = useState<DrinkDetails>();
	const [drinkName, setDrinkName] = useState("");
	const [drinkId, setDrinkId] = useState(-1);

	const [currDrinkToppings, setCurrDrinkToppings] = useState<{[key: string]: boolean}>({});

	const [currDrinks, setCurrDrinks] = useState<OrderDrink[]>([]);

	const [currCost, setCurrCost] = useState<number>(0.00);

	const [isCheckoutLoading, setCheckoutLoading] = useState(false);


	function onCheckoutFormSubmit(data: z.infer<typeof checkoutFormSchema>) {
		setCheckoutLoading(true);

		let drinksSubmitted: boolean[] = Array(currDrinks.length).fill(false);
		let orderSubmitted = false;
		let transactionSubmitted = false;

		function handlePush() {
			for (const drink in drinksSubmitted) {
				if (!drinksSubmitted[drink]) return false;
			}
			if (!(orderSubmitted && transactionSubmitted)) return false;

			console.log("All data pushed to DB.");

			setCurrCost(0);
			setCurrDrinks([]);

			console.log("Checked out!");
			setCheckoutLoading(false);
			setCheckoutDrawerOpen(false);
		}

		console.log("checkout submitted");
		const customerName = data.customerName;
		console.log(customerName);

		const orderId = v4();
		console.log(`OrderID: ${orderId}`);
		for (const orderDrinkString in currDrinks) {
			const orderDrink = currDrinks[orderDrinkString];
			pushDrinkConnectorToDB(orderDrink, orderId).then((result) => {
				drinksSubmitted[orderDrinkString] = true;
				handlePush();
			});
		}
		pushOrderToDB(orderId, customerName).then((result) => {orderSubmitted = true; handlePush()});
		// TODO: Replace tip, and employeeID with the appropriate values.
		pushTransactionToDB(orderId, customerName, currCost, 0, 0).then((result) => {transactionSubmitted = true; handlePush()});
	}

	return (
		<div className="flex flex-row w-full shrink h-full overflow-y-auto">
			{/* Drink order drawer */}
			<Drawer open={drawerOpen} onOpenChange={setDrawerOpen}>
				<DrawerContent>
					<DrawerHeader>
						<DrawerTitle>{drinkDetails?.displayName}</DrawerTitle>
						<DrawerDescription>{(drinkDetails?.cost ?? 0).toFixed(2)}</DrawerDescription>
					</DrawerHeader>
					<div className="grid grid-cols-4 gap-4 px-4">
						{
							drinkToppings.map((topping, index) => (
								<Toggle
									className="py-8 text-lg"
									variant="outline"
									key={index}
									onPressedChange={(pressed) => {
										let newDrinkToppings = currDrinkToppings;
										currDrinkToppings[topping.toppingId] = pressed;
										setCurrDrinkToppings(newDrinkToppings);
									}}
								>
									{topping.displayName}
								</Toggle>
							))
						}
					</div>
					<DrawerFooter>
						<Button
							size="lg"
							onClick={() => {
								let newDrinks = currDrinks;
								newDrinks.push(
									{
										drinkId: drinkDetails?.drinkId ?? 0,
										displayName: drinkDetails?.displayName ?? "",
										cost: drinkDetails?.cost ?? 0,
										toppings: currDrinkToppings,
									}
								)
								setCurrDrinks(newDrinks);
								console.log(currDrinkToppings);
								setCurrDrinkToppings({});
								setCurrCost(currCost + (drinkDetails?.cost ?? 0));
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
					</form>
					<div className="flex flex-col gap-2">
						{
							currDrinks.map((drink, index) => (
								<Item variant="outline" key={index}>
									{drink.displayName}
								</Item>
							))
						}
					</div>
					<DrawerFooter>
						<Button
							size="lg"
							type="submit"
							form="checkout-form"
							disabled={isCheckoutLoading}
						>
							{isCheckoutLoading && <Spinner data-icon="inline-end"/>}
							Checkout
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
				<Button variant="secondary">Back</Button>
			</div>
			<div className="grid grid-cols-4 px-4 py-4 gap-4 grow overflow-y-auto">
				{
					drinks.map((item, index) => (
						<Button className="aspect-square h-full w-full whitespace-normal" key={index}
						        onClick={() => {
							        setDrinkDetails(item);
							        setDrawerOpen(true);
							        setDrinkName(item.displayName);
							        setDrinkId(item.drinkId);
						        }}
						>
							{item.displayName}
						</Button>
					))
				}
			</div>
			<div className="flex flex-col basis-64 lg:basis-96 py-4 px-4 gap-4 bg-card border-l">
				{
					currDrinks.map((item, index) => (
						<Item key={index} variant="outline" className="flex flex-row">
							<p>{item.displayName}</p>
							<Button size="icon" variant="destructive" className="ml-auto"
							        onClick={() => {
										setCurrCost(currCost - item.cost);
								        let newDrinks = currDrinks.toSpliced(index, 1);
								        console.log(newDrinks);
								        setCurrDrinks(newDrinks);
							        }}
							>
								<XIcon/>
							</Button>
						</Item>
					))
				}
				<Item variant="outline" className="mt-auto">
					${currCost.toFixed(2)}
				</Item>
			</div>
		</div>
	);
}