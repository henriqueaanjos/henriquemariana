"use client";

import {
  Armchair,
  MagnifyingGlass,
  SidebarSimple,
  UsersThree,
  X,
} from "@phosphor-icons/react";
import { useMemo, useState } from "react";

import type { AdminSeatingGuest } from "@/src/services/admin-seating";

type GuestFilter = "all" | "unseated" | "seated";

interface SeatingGuestPanelProps {
  guests: AdminSeatingGuest[];
  selectedGuestId: string | null;
  onSelectGuest: (guestId: string) => void;
  onUnassignGuest: (guestId: string) => void;
  onCollapse?: () => void;
}

export function SeatingGuestPanel({
  guests,
  selectedGuestId,
  onSelectGuest,
  onUnassignGuest,
  onCollapse,
}: SeatingGuestPanelProps) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<GuestFilter>("all");

  const selectedGuest = guests.find(
    (guest) => guest.id === selectedGuestId,
  );

  const unseatedCount = useMemo(
    () => guests.filter((guest) => guest.numMesa === null).length,
    [guests],
  );
  const seatedCount = guests.length - unseatedCount;

  const filteredGuests = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return guests.filter((guest) => {
      const matchesSearch =
        !normalizedSearch ||
        guest.name.toLowerCase().includes(normalizedSearch) ||
        guest.familyName
          .toLowerCase()
          .includes(normalizedSearch);

      const matchesFilter =
        filter === "all" ||
        (filter === "seated" && guest.numMesa !== null) ||
        (filter === "unseated" && guest.numMesa === null);

      return matchesSearch && matchesFilter;
    });
  }, [guests, search, filter]);

  const filters: {
    value: GuestFilter;
    label: string;
    count: number;
  }[] = [
    { value: "all", label: "Todos", count: guests.length },
    {
      value: "unseated",
      label: "Sem mesa",
      count: unseatedCount,
    },
    {
      value: "seated",
      label: "Sentados",
      count: seatedCount,
    },
  ];

  return (
    <section className="flex h-full max-h-full min-h-0 flex-col overflow-hidden rounded-[28px] border border-[#2c2925]/7 bg-[#fffdf9]">
      <div className="border-b border-[#2c2925]/6 px-5 py-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-[#2c2925]/35">
              Convidados
            </p>

            <h2 className="mt-1 font-serif text-2xl tracking-[-0.035em] text-[#2c2925]">
              Confirmados e pendentes
            </h2>
          </div>

          {onCollapse ? (
            <button
              type="button"
              onClick={onCollapse}
              title="Retrair painel de convidados"
              aria-label="Retrair painel de convidados"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#6e4c12]/8 text-[#6e4c12] transition hover:bg-[#6e4c12]/14 hover:text-[#6e4c12] active:scale-95"
            >
              <SidebarSimple size={19} weight="duotone" />
            </button>
          ) : (
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#6e4c12]/8 text-[#6e4c12]">
              <UsersThree size={19} weight="duotone" />
            </span>
          )}
        </div>

        <div className="relative mt-4">
          <MagnifyingGlass
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#2c2925]/30"
          />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar convidado ou família..."
            className="h-10 w-full rounded-full border border-[#2c2925]/8 bg-white/70 pl-10 pr-9 text-[12px] text-[#2c2925] outline-none transition placeholder:text-[#2c2925]/30 focus:border-[#6e4c12]/30 focus:bg-white focus:ring-4 focus:ring-[#6e4c12]/5"
          />

          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Limpar busca"
              className="absolute right-3 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-[#2c2925]/30 transition hover:bg-[#2c2925]/5 hover:text-[#2c2925]/60"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {filters.map((item) => {
            const isActive = filter === item.value;

            return (
              <button
                key={item.value}
                type="button"
                onClick={() => setFilter(item.value)}
                className={[
                  "flex h-7 items-center gap-1.5 rounded-full px-3 text-[10px] font-medium transition-colors",
                  isActive
                    ? "bg-[#2c2925] text-white"
                    : "bg-[#2c2925]/5 text-[#2c2925]/45 hover:bg-[#2c2925]/8 hover:text-[#2c2925]/70",
                ].join(" ")}
              >
                {item.label}
                <span
                  className={
                    isActive
                      ? "text-white/55"
                      : "text-[#2c2925]/30"
                  }
                >
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>

        {selectedGuest && (
          <div className="mt-3 flex items-start justify-between gap-3 rounded-2xl border border-[#d9b982]/40 bg-[#d9b982]/12 px-3.5 py-2.5">
            <p className="text-[11px] leading-4 text-[#6e4c12]">
              <span className="font-semibold">
                {selectedGuest.name}
              </span>{" "}
              selecionado. Clique em uma mesa do mapa para sentá-lo ou arraste-o até ela.
            </p>

            <button
              type="button"
              onClick={() => onSelectGuest(selectedGuest.id)}
              aria-label="Cancelar seleção"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#6e4c12]/55 transition hover:bg-[#6e4c12]/10 hover:text-[#6e4c12]"
            >
              <X size={13} />
            </button>
          </div>
        )}
      </div>

      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
        {guests.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#2c2925]/5 text-[#2c2925]/30">
              <UsersThree size={22} />
            </div>

            <p className="mt-3 font-serif text-lg text-[#2c2925]">
              Nenhum convidado disponível
            </p>

            <p className="mt-1 max-w-56 text-[11px] leading-5 text-[#2c2925]/40">
              Cadastre convidados na aba Convidados. Apenas confirmados e pendentes aparecem aqui.
            </p>
          </div>
        ) : filteredGuests.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#2c2925]/5 text-[#2c2925]/30">
              <MagnifyingGlass size={20} />
            </div>

            <p className="mt-3 text-[12px] font-medium text-[#2c2925]">
              Nenhum convidado encontrado
            </p>

            <p className="mt-1 max-w-52 text-[10px] leading-4 text-[#2c2925]/40">
              Tente ajustar a busca ou o filtro selecionado.
            </p>
          </div>
        ) : (
          filteredGuests.map((guest) => {
            const isSelected = guest.id === selectedGuestId;
            const isSeated = guest.numMesa !== null;

            return (
              <div
                key={guest.id}
                role="button"
                tabIndex={0}
                draggable
                onDragStart={(event) => {
                  event.dataTransfer.setData(
                    "application/x-seating-guest",
                    guest.id,
                  );
                  event.dataTransfer.setData(
                    "text/plain",
                    guest.id,
                  );
                  event.dataTransfer.effectAllowed = "move";
                }}
                onClick={() => onSelectGuest(guest.id)}
                onKeyDown={(event) => {
                  if (
                    event.key === "Enter" ||
                    event.key === " "
                  ) {
                    event.preventDefault();
                    onSelectGuest(guest.id);
                  }
                }}
                className={[
                  "group cursor-grab rounded-2xl border p-3 transition-all active:cursor-grabbing",
                  isSelected
                    ? "border-[#6e4c12]/45 bg-[#d9b982]/12 shadow-[0_8px_24px_rgba(110,76,18,0.08)]"
                    : "border-[#2c2925]/6 bg-white/65 hover:border-[#6e4c12]/20 hover:bg-white",
                ].join(" ")}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-medium text-[#2c2925]">
                      {guest.name}
                    </p>

                    <p className="mt-0.5 truncate text-[10px] text-[#2c2925]/40">
                      {guest.familyName}
                    </p>
                  </div>

                  <span
                    className={[
                      "mt-0.5 h-2 w-2 shrink-0 rounded-full",
                      guest.status === "confirmed"
                        ? "bg-[#6f8a5f]"
                        : "bg-[#c59a4b]",
                    ].join(" ")}
                    title={
                      guest.status === "confirmed"
                        ? "Confirmado"
                        : "Pendente"
                    }
                  />
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <span
                    className={[
                      "inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[9px] font-medium",
                      isSeated
                        ? "bg-[#6e4c12]/8 text-[#6e4c12]"
                        : "bg-[#2c2925]/4 text-[#2c2925]/35",
                    ].join(" ")}
                  >
                    <Armchair size={11} weight="duotone" />
                    {isSeated
                      ? `Mesa ${guest.numMesa}`
                      : "Sem mesa"}
                  </span>

                  {isSeated && (
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        onUnassignGuest(guest.id);
                      }}
                      onKeyDown={(event) =>
                        event.stopPropagation()
                      }
                      title="Retirar da mesa"
                      aria-label={`Retirar ${guest.name} da mesa`}
                      className="flex h-6 items-center gap-1 rounded-full px-2 text-[9px] font-medium text-[#8D4B42]/70 transition hover:bg-[#8D4B42]/8 hover:text-[#8D4B42]"
                    >
                      <X size={11} />
                      Retirar
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
