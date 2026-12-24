import axios from "axios";

export interface AdminGiftItem {
  id: string;
  name: string;
  suggestedModel: string;
  reservedBy: string | null;
  reservedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface GiftItemPayload {
  name: string;
  suggestedModel: string;
}

export async function getAdminGiftItems(): Promise<
  AdminGiftItem[]
> {
  const { data } = await axios.get<AdminGiftItem[]>(
    "/api/admin/gifts",
  );

  return data;
}

export async function createAdminGiftItem(
  payload: GiftItemPayload,
): Promise<AdminGiftItem> {
  const { data } = await axios.post<AdminGiftItem>(
    "/api/admin/gifts",
    payload,
  );

  return data;
}

export async function updateAdminGiftItem(
  itemId: string,
  payload: GiftItemPayload,
): Promise<AdminGiftItem> {
  const { data } = await axios.patch<AdminGiftItem>(
    `/api/admin/gifts/${itemId}`,
    payload,
  );

  return data;
}

export async function deleteAdminGiftItem(itemId: string) {
  const { data } = await axios.delete(
    `/api/admin/gifts/${itemId}`,
  );

  return data;
}

export async function reserveAdminGiftItem(
  itemId: string,
  name: string,
): Promise<AdminGiftItem> {
  const { data } = await axios.post<AdminGiftItem>(
    `/api/admin/gifts/${itemId}/reserve`,
    { name },
  );

  return data;
}

export async function cancelAdminGiftReservation(
  itemId: string,
): Promise<AdminGiftItem> {
  const { data } = await axios.delete<AdminGiftItem>(
    `/api/admin/gifts/${itemId}/reserve`,
  );

  return data;
}
