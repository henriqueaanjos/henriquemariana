"use client";

import {
  Armchair,
  MagnifyingGlass,
  X,
} from "@phosphor-icons/react";
import { useMemo, useState } from "react";

import type {
  AdminSeatingGuest,
  AdminSeatingTable,
} from "@/src/services/admin-seating";

interface SeatingTableViewProps {
  tables: AdminSeatingTable[];
  guests: AdminSeatingGuest[];
  maxGuests: number;
}

export function SeatingTableView({
  tables,
  guests,
  maxGuests,
}: SeatingTableViewProps) {
  const [search, setSearch] = useState("");

  const normalizedSearch = search.trim().toLowerCase();
  const hasSearch = normalizedSearch.length > 0;

  const validTableNumbers = useMemo(
    () => new Set(tables.map((table) => table.number)),
    [tables],
  );

  const sortedTables = useMemo(
    () => [...tables].sort((a, b) => a.number - b.number),
    [tables],
  );

  const unassignedGuests = useMemo(
    () =>
      guests
        .filter(
          (guest) =>
            guest.numMesa === null ||
            !validTableNumbers.has(guest.numMesa),
        )
        .filter((guest) => {
          if (!hasSearch) return true;

          return (
            guest.name
              .toLowerCase()
              .includes(normalizedSearch) ||
            guest.familyName
              .toLowerCase()
              .includes(normalizedSearch)
          );
        })
        .sort((a, b) =>
          a.name.localeCompare(b.name, "pt-BR"),
        ),
    [
      guests,
      validTableNumbers,
      hasSearch,
      normalizedSearch,
    ],
  );

  const tableGroups = useMemo(() => {
    return sortedTables
      .map((table) => {
        const tableGuests = guests
          .filter((guest) => guest.numMesa === table.number)
          .sort((a, b) =>
            a.name.localeCompare(b.name, "pt-BR"),
          );

        if (!hasSearch) {
          return { table, guests: tableGuests };
        }

        const tableNumberMatches =
          `mesa ${table.number}`.includes(normalizedSearch) ||
          String(table.number) === normalizedSearch;

        if (tableNumberMatches) {
          return { table, guests: tableGuests };
        }

        const matchingGuests = tableGuests.filter(
          (guest) =>
            guest.name
              .toLowerCase()
              .includes(normalizedSearch) ||
            guest.familyName
              .toLowerCase()
              .includes(normalizedSearch),
        );

        return { table, guests: matchingGuests };
      })
      .filter(
        (group) =>
          !hasSearch ||
          group.guests.length > 0 ||
          `mesa ${group.table.number}`.includes(
            normalizedSearch,
          ) ||
          String(group.table.number) === normalizedSearch,
      );
  }, [
    sortedTables,
    guests,
    hasSearch,
    normalizedSearch,
  ]);

  const seatedCount = guests.filter(
    (guest) =>
      guest.numMesa !== null &&
      validTableNumbers.has(guest.numMesa),
  ).length;
  const unseatedCount = guests.length - seatedCount;

  const showUnassignedGroup =
    unassignedGuests.length > 0 ||
    (!hasSearch && unseatedCount > 0);

  const hasNoVisibleGroups =
    tableGroups.length === 0 && !showUnassignedGroup;

  const hasNoData = tables.length === 0 && guests.length === 0;

  return (
    <section className="overflow-hidden rounded-[28px] border border-[#2c2925]/7 bg-white/60">
      <div className="flex flex-col gap-4 border-b border-[#2c2925]/6 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-[#2c2925]/35">
            Visualização em tabela
          </p>

          <p className="mt-1 text-[11px] text-[#2c2925]/50">
            {seatedCount} convidado
            {seatedCount === 1 ? "" : "s"} sentado
            {seatedCount === 1 ? "" : "s"} ·{" "}
            {unseatedCount} sem mesa
          </p>
        </div>

        <div className="relative w-full sm:max-w-xs">
          <MagnifyingGlass
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#2c2925]/30"
          />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar convidado, família ou mesa..."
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
      </div>

      <div className="hidden grid-cols-[190px_minmax(0,1fr)] border-b border-[#2c2925]/7 bg-[#f7f4ef]/70 sm:grid">
        <div className="px-5 py-3 text-[9px] font-semibold uppercase tracking-[0.18em] text-[#2c2925]/35">
          Mesa
        </div>
        <div className="px-5 py-3 text-[9px] font-semibold uppercase tracking-[0.18em] text-[#2c2925]/35">
          Nome do Convidado
        </div>
      </div>

      {hasNoData ? (
        <div className="flex min-h-72 flex-col items-center justify-center px-6 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#2c2925]/5 text-[#2c2925]/35">
            <Armchair size={24} weight="duotone" />
          </div>

          <h3 className="font-serif text-2xl text-[#2c2925]">
            Nenhum convidado cadastrado
          </h3>

          <p className="mt-2 max-w-sm text-sm leading-6 text-[#2c2925]/40">
            Cadastre convidados confirmados ou pendentes para montar o mapa de mesas.
          </p>
        </div>
      ) : hasNoVisibleGroups ? (
        <div className="flex min-h-72 flex-col items-center justify-center px-6 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#2c2925]/5 text-[#2c2925]/35">
            <MagnifyingGlass size={23} />
          </div>

          <h3 className="font-serif text-2xl text-[#2c2925]">
            Nenhum resultado encontrado
          </h3>

          <p className="mt-2 max-w-sm text-sm leading-6 text-[#2c2925]/40">
            Não encontramos convidados ou mesas para o termo pesquisado.
          </p>
        </div>
      ) : (
        <div>
          {tableGroups.map(({ table, guests: tableGuests }) => {
            const allTableGuestsCount = guests.filter(
              (guest) => guest.numMesa === table.number,
            ).length;

            return (
              <div
                key={table.id}
                className="grid grid-cols-1 border-b border-[#2c2925]/6 sm:grid-cols-[190px_minmax(0,1fr)]"
              >
                <div className="flex items-center gap-3 bg-[#f7f4ef]/60 px-5 py-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#6e4c12] font-serif text-sm text-white">
                    {String(table.number).padStart(2, "0")}
                  </span>

                  <div>
                    <p className="text-sm font-medium text-[#2c2925]">
                      Mesa {table.number}
                    </p>

                    <p
                      className={[
                        "mt-0.5 text-[10px]",
                        allTableGuestsCount > maxGuests
                          ? "text-[#8D4B42]"
                          : "text-[#2c2925]/40",
                      ].join(" ")}
                    >
                      {allTableGuestsCount}/{maxGuests}{" "}
                      convidado
                      {allTableGuestsCount === 1 ? "" : "s"}
                    </p>
                  </div>
                </div>

                <div className="divide-y divide-[#2c2925]/5">
                  {tableGuests.length === 0 ? (
                    <div className="px-5 py-4 text-[12px] italic text-[#2c2925]/30">
                      Nenhum convidado sentado
                    </div>
                  ) : (
                    tableGuests.map((guest) => (
                      <div
                        key={guest.id}
                        className="flex items-center justify-between gap-3 px-5 py-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-[13px] text-[#2c2925]">
                            {guest.name}
                          </p>

                          <p className="mt-0.5 truncate text-[10px] text-[#2c2925]/40">
                            {guest.familyName}
                          </p>
                        </div>

                        <span
                          title={
                            guest.status === "confirmed"
                              ? "Confirmado"
                              : "Pendente"
                          }
                          className={[
                            "h-2 w-2 shrink-0 rounded-full",
                            guest.status === "confirmed"
                              ? "bg-[#6f8a5f]"
                              : "bg-[#c59a4b]",
                          ].join(" ")}
                        />
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}

          {showUnassignedGroup && (
            <div className="grid grid-cols-1 sm:grid-cols-[190px_minmax(0,1fr)]">
              <div className="flex items-center gap-3 bg-[#f7f4ef]/60 px-5 py-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2c2925]/8 text-[#2c2925]/45">
                  <Armchair size={17} weight="duotone" />
                </span>

                <div>
                  <p className="text-sm font-medium text-[#2c2925]">
                    Sem mesa
                  </p>

                  <p className="mt-0.5 text-[10px] text-[#2c2925]/40">
                    {hasSearch
                      ? unassignedGuests.length
                      : unseatedCount}{" "}
                    convidado
                    {(hasSearch
                      ? unassignedGuests.length
                      : unseatedCount) === 1
                      ? ""
                      : "s"}
                  </p>
                </div>
              </div>

              <div className="divide-y divide-[#2c2925]/5">
                {unassignedGuests.length === 0 ? (
                  <div className="px-5 py-4 text-[12px] italic text-[#2c2925]/30">
                    Nenhum convidado sem mesa
                  </div>
                ) : (
                  unassignedGuests.map((guest) => (
                    <div
                      key={guest.id}
                      className="flex items-center justify-between gap-3 px-5 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[13px] text-[#2c2925]">
                          {guest.name}
                        </p>

                        <p className="mt-0.5 truncate text-[10px] text-[#2c2925]/40">
                          {guest.familyName}
                        </p>
                      </div>

                      <span
                        title={
                          guest.status === "confirmed"
                            ? "Confirmado"
                            : "Pendente"
                        }
                        className={[
                          "h-2 w-2 shrink-0 rounded-full",
                          guest.status === "confirmed"
                            ? "bg-[#6f8a5f]"
                            : "bg-[#c59a4b]",
                        ].join(" ")}
                      />
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
