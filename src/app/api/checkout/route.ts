import { NextRequest } from "next/server";
import { checkout } from "@/app/api/db"; // wherever you put the checkout function

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const result = await checkout(
            body.customerName,
            body.employeeId,
            body.items,
            body.cost,
            body.tip,
        );
        return Response.json(result);
    } catch (error: any) {
        return Response.json({ error: error.message }, { status: 500 });
    }
}