import TestComponent from "@/app/test/components/TestComponent";
import TestComponentWithProps from "@/app/test/components/TestComponentWithProps";

export default function Test() {
	return (
		<div>
			<p>This demonstrates how to create a page. Note the directory structure:</p>
			<p>This file is located at app/test/page.tsx, so it is the page for http://localhost:3000/test</p>
			<p>Also notice that it inherits the layout in app/layout.tsx.</p>
			<TestComponent />
			<TestComponentWithProps text="Look, I can pass in text as an argument!"/>
		</div>
	)
}