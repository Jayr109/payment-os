"use client";

import {Button} from "@headlessui/react"
import React from "react";

export default function CashierSideButton({children, clickFnAction}: {children: React.ReactNode, clickFnAction?: () => void}) {
	return (
		<Button
			className="bg-blue-500 mx-4 px-4 py-2 text-center align-middle rounded-xl text-2xl
			data-hover:bg-blue-600 data-hover:data-active:bg-blue-700 transition-colors"
			onClick={clickFnAction}
		>
			{children}
		</Button>
	)
}