export interface CreatedOrder {
  orderId: string;
}

export interface FetchedPayment {
  rzpPaymentId: string;
  status: string; // "captured" | "created" | "failed"
  amountPaise: number;
  method: string | null;
}

export interface PaymentProvider {
  createOrder(amountPaise: number, receipt: string): Promise<CreatedOrder>;
  fetchOrderPayments(orderId: string): Promise<FetchedPayment[]>;
  verifyWebhookSignature(rawBody: string, signature: string): boolean;
}
