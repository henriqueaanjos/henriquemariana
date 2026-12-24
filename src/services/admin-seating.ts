import axios from "axios";
import type { AgeGroup } from "@/src/libs/age-group";

export interface AdminSeatingTable {
  id: string;
  number: number;
  positionX: number;
  positionY: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminSeatingSettings {
  id: string;
  maxGuestsPerTable: number;
  createdAt: string;
  updatedAt: string;
}

export type AdminSeatingGuestStatus =
  | "confirmed"
  | "pending";

export interface AdminSeatingGuest {
  id: string;
  name: string;
  familyId: string;
  familyName: string;
  status: AdminSeatingGuestStatus;
  ageGroup: AgeGroup;
  numMesa: number | null;
}

export interface AdminSeatingData {
  tables: AdminSeatingTable[];
  settings: AdminSeatingSettings;
  guests: AdminSeatingGuest[];
}

export interface SeatingTablePayload {
  number: number;
  positionX?: number;
  positionY?: number;
}

export async function getAdminSeatingData(): Promise<AdminSeatingData> {
  const { data } = await axios.get<AdminSeatingData>(
    "/api/admin/seating",
  );

  return data;
}

export async function createAdminSeatingTable(
  payload: SeatingTablePayload,
): Promise<AdminSeatingTable> {
  const { data } = await axios.post<AdminSeatingTable>(
    "/api/admin/seating/tables",
    payload,
  );

  return data;
}

export async function updateAdminSeatingTable(
  tableId: string,
  payload: Partial<SeatingTablePayload>,
): Promise<AdminSeatingTable> {
  const { data } = await axios.patch<AdminSeatingTable>(
    `/api/admin/seating/tables/${tableId}`,
    payload,
  );

  return data;
}

export async function deleteAdminSeatingTable(
  tableId: string,
): Promise<{ ok: true }> {
  const { data } = await axios.delete<{ ok: true }>(
    `/api/admin/seating/tables/${tableId}`,
  );

  return data;
}

export async function updateAdminSeatingSettings(
  maxGuestsPerTable: number,
): Promise<AdminSeatingSettings> {
  const { data } = await axios.patch<AdminSeatingSettings>(
    "/api/admin/seating/settings",
    { maxGuestsPerTable },
  );

  return data;
}

export async function assignAdminSeatingGuest(
  guestId: string,
  numMesa: number | null,
): Promise<unknown> {
  const { data } = await axios.patch(
    `/api/admin/seating/guests/${guestId}`,
    { numMesa },
  );

  return data;
}
