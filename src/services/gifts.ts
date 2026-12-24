import axios from "axios";

interface CreateGiftCheckoutResponse {
  id: string;
  checkoutUrl: string;
}

export interface GiftItem {
  id: string;
  name: string;
  suggestedModel: string;
  reserved: boolean;
  createdAt: string;
}

export async function createGiftCheckout(amount: number) {
  const { data } = await axios.post<CreateGiftCheckoutResponse>(
    "/api/gifts/checkout",
    { amount },
  );

  return data;
}

export async function getGiftItems(): Promise<GiftItem[]> {
  const { data } = await axios.get<GiftItem[]>(
    "/api/gifts/items",
  );

  return data;
}

export async function reserveGiftItem(
  itemId: string,
  name: string,
) {
  const { data } = await axios.post(
    `/api/gifts/items/${itemId}/reserve`,
    { name },
  );

  return data;
}
