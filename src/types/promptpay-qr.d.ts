declare module "promptpay-qr" {
  export interface Options {
    amount?: number;
  }
  export default function generatePayload(target: string, options?: Options): string;
}
