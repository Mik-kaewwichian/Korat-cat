import { NextRequest, NextResponse } from "next/server";
import { generatePromptPayQrDataUrl } from "@/lib/promptpay";
import { getPublicStoreSettings } from "@/lib/store-data";

export async function GET(req: NextRequest) {
  try {
    const amountParam = req.nextUrl.searchParams.get("amount");
    const amount = Number(amountParam ?? 0);

    if (Number.isNaN(amount) || amount < 0) {
      return NextResponse.json({ error: "ยอดเงินไม่ถูกต้อง" }, { status: 400 });
    }

    const settings = await getPublicStoreSettings();
    const { payload, dataUrl } = await generatePromptPayQrDataUrl(
      settings.promptpay_id,
      amount
    );

    return NextResponse.json({
      promptpayId: settings.promptpay_id,
      amount,
      payload,
      dataUrl,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "ไม่สามารถสร้าง QR Code ได้";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
