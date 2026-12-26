import { processWebhook } from "@/lib/payments/webhook";

/** نقطة استقبال إشعارات بوابات الدفع: /api/webhooks/<provider> */
export async function POST(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params;
  const rawBody = await req.text();
  try {
    const r = await processWebhook(provider, rawBody, req.headers);
    return new Response(r.body, { status: r.status });
  } catch (e) {
    // توقيع غير صالح أو حمولة مشوّهة
    return new Response(e instanceof Error ? e.message : "bad request", { status: 400 });
  }
}

export async function GET() {
  return new Response("webhook endpoint — POST only", { status: 405 });
}
