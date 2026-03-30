"use client";

import CashierSideButton from "@/components/bigButton";

const tempGridList = [
	"1",
	"2",
	"3",
	"4",
	"5",
	"6",
	"7",
	"8",
	"9",
	"10",
	"11",
	"12",
]

export default function Cashier() {
	return (
		<div className="flex flex-row min-w-full min-h-full">
			<div className="flex flex-col basis-64 py-4 gap-4">
				<CashierSideButton text={"Checkout"} clickFnAction={() => {console.log("Checkout")}}/>
				<CashierSideButton text={"Back"} clickFnAction={() => {console.log("Back")}}/>
			</div>
			<div className="grid grid-cols-4 gap-2 grow">
				{
					tempGridList.map((item, index) => (
						<p className="bg-blue-950" key={index}>{item}</p>
					))
				}
			</div>
			{/*<div className="flex flex-col">*/}
			{/*	<*/}
			{/*</div>*/}
		</div>
	);
}