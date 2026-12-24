"use client";

import {
  Armchair,
  Plus,
  UsersThree,
} from "@phosphor-icons/react";
import { useMemo } from "react";

import type {
  AdminSeatingGuest,
  AdminSeatingTable,
} from "@/src/services/admin-seating";
import { SeatingTableNode } from "./SeatingTableNode";

interface SeatingCanvasProps {
  tables: AdminSeatingTable[];
  guests: AdminSeatingGuest[];
  maxGuests: number;
  selectedGuestId: string | null;
  onAssignGuest: (
    guestId: string,
    tableNumber: number,
  ) => void;
  onUnassignGuest: (guestId: string) => void;
  onMoveTable: (
    tableId: string,
    positionX: number,
    positionY: number,
  ) => void;
  onEditTable: (table: AdminSeatingTable) => void;
  onDeleteTable: (table: AdminSeatingTable) => void;
  onCreateTable: () => void;
}

export function SeatingCanvas({
  tables,
  guests,
  maxGuests,
  selectedGuestId,
  onAssignGuest,
  onUnassignGuest,
  onMoveTable,
  onEditTable,
  onDeleteTable,
  onCreateTable,
}: SeatingCanvasProps) {
  const guestsByTable = useMemo(() => {
    const map = new Map<number, AdminSeatingGuest[]>();

    for (const table of tables) {
      map.set(table.number, []);
    }

    for (const guest of guests) {
      if (guest.numMesa === null) continue;

      const list = map.get(guest.numMesa);

      if (list) {
        list.push(guest);
      }
    }

    for (const list of map.values()) {
      list.sort((a, b) =>
        a.name.localeCompare(b.name, "pt-BR"),
      );
    }

    return map;
  }, [tables, guests]);

  const sortedTables = useMemo(
    () =>
      [...tables].sort((a, b) => a.number - b.number),
    [tables],
  );

  return (
    <section className="overflow-hidden rounded-[28px] border border-[#2c2925]/7 bg-white/55">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2c2925]/6 px-5 py-4">
        <div>
          <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-[#2c2925]/35">
            Vista aérea
          </p>

          <p className="mt-1 text-[11px] leading-5 text-[#2c2925]/50">
            Arraste as mesas pelo cabeçalho para posicioná-las e arraste os convidados até uma mesa para sentá-los.
          </p>
        </div>

        <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#6e4c12]/8 px-3 text-[10px] font-medium text-[#6e4c12]">
          <UsersThree size={13} weight="duotone" />
          {guests.length} convidado
          {guests.length === 1 ? "" : "s"}
        </span>
      </div>

      <div className="overflow-x-auto p-3 sm:p-4">
        <div
          data-seating-canvas
          style={{
            backgroundColor: "#f5f0e7",
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(110, 76, 18, 0.13) 1px, transparent 0)",
            backgroundSize: "22px 22px",
          }}
          className="relative h-[620px] min-w-[900px] overflow-hidden rounded-[24px] border border-[#2c2925]/6"
        >
          {sortedTables.length === 0 ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#6e4c12]/10 bg-white/60 text-[#6e4c12]/60 shadow-[0_12px_30px_rgba(44,41,37,0.06)]">
                <Armchair size={30} weight="duotone" />
              </div>

              <h3 className="mt-4 font-serif text-2xl tracking-[-0.03em] text-[#2c2925]">
                Nenhuma mesa no mapa
              </h3>

              <p className="mt-2 max-w-sm text-[12px] leading-5 text-[#2c2925]/45">
                Adicione a primeira mesa para começar a montar o mapa dos convidados.
              </p>

              <button
                type="button"
                onClick={onCreateTable}
                className="mt-5 flex h-10 items-center gap-2 rounded-full bg-[#2c2925] px-5 text-[11px] font-medium text-white transition hover:bg-[#6e4c12]"
              >
                <Plus size={14} />
                Adicionar primeira mesa
              </button>
            </div>
          ) : (
            sortedTables.map((table) => (
              <SeatingTableNode
                key={table.id}
                table={table}
                guests={guestsByTable.get(table.number) ?? []}
                maxGuests={maxGuests}
                selectedGuestId={selectedGuestId}
                onAssignGuest={onAssignGuest}
                onUnassignGuest={onUnassignGuest}
                onMoveTable={onMoveTable}
                onEditTable={onEditTable}
                onDeleteTable={onDeleteTable}
              />
            ))
          )}
        </div>
      </div>
    </section>
  );
}
