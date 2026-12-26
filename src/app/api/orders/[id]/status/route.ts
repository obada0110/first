import { NextResponse } from "next/server";
import { getOrderByAccessToken } from "@/lib/orders";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = new URL(req.url).searchParams.get("t");
  const order = await getOrderByAccessToken(id, t);
  if (!order) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ status: order.status }, { headers: { "Cache-Control": "no-store" } });
}
