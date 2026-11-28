import generatePayload from "promptpay-qr";
import QRCode from "qrcode";

export async function generatePromptPayQrDataUrl(
  promptpayId: string,
  amount: number
): Promise<{ payload: string; dataUrl: string }> {
  const sanitizedId = promptpayId.replace(/[^0-9]/g, "");
  if (!sanitizedId) {
    throw new Error("กรุณาตั้งค่าหมายเลข PromptPay ในหน้าตั้งค่าร้านค้า");
  }

  const payload = generatePayload(sanitizedId, {
    amount: amount > 0 ? Number(amount.toFixed(2)) : undefined,
  });

  const dataUrl = await QRCode.toDataURL(payload, {
    width: 360,
    margin: 2,
    color: {
      dark: "#1E2E3E",
      light: "#FFFFFF",
    },
  });

  return { payload, dataUrl };
}
