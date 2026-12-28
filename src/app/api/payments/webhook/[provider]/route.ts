import { applyPaymentEvent } from "@/lib/orders";
import { getProviderById } from "@/lib/payments";

type Ctx = { params: Promise<{ provider: string }> };

/**
 * نقطة استقبال أحداث مزود الدفع. كل مزود يتحقق من توقيعه بنفسه.
 * إذا كان المزود غير مُعدّ يتم رفض الطلب ولا يُعتمد أي دفع.
 */
export async function POST(req: Request, { params }: Ctx) {
  const { provider: providerId } = await params;
  const provider = getProviderById(providerId);
  if (!provider || provider.missingConfig().length > 0) {
    return Response.json({ ok: false, error: "provider_not_configured" }, { status: 404 });
  }

  let event;
  try {
    event = await provider.parseWebhook(req);
  } catch (error) {
    console.error("[webhook] signature/parse error", providerId, error);
    return Response.json({ ok: false, error: "invalid_signature" }, { status: 400 });
  }

  if (!event) return Response.json({ ok: true, ignored: true });

  try {
    const result = await applyPaymentEvent(provider.id, event);
    return Response.json({ ok: true, result });
  } catch (error) {
    console.error("[webhook] processing error", providerId, error);
    return Response.json({ ok: false, error: "processing_failed" }, { status: 500 });
  }
}
