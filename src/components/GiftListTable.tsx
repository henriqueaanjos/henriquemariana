"use client";

import { useState } from "react";
import {
  CheckIcon,
  GiftIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";

import { getGiftItems, type GiftItem } from "@/src/services/gifts";
import { LiquidGlassWrapper } from "./LiquidGlassWrapper";
import { ReserveGiftModal } from "./Modals/ReserveGiftModal";

export function GiftListTable() {
  const [selectedItem, setSelectedItem] =
    useState<GiftItem | null>(null);

  const itemsQuery = useQuery({
    queryKey: ["gift-items"],
    queryFn: getGiftItems,
  });

  const items = itemsQuery.data ?? [];

  return (
    <>
      <LiquidGlassWrapper className="w-full rounded-3xl bg-black/70">
        <div className="w-full overflow-x-auto p-4 sm:p-6">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead>
              <tr className="border-b border-primary/40">
                <th className="pb-3 pr-4 font-lora text-[11px] font-normal uppercase tracking-[0.14em] text-primary-light/60">
                  Produto
                </th>

                <th className="pb-3 pr-4 font-lora text-[11px] font-normal uppercase tracking-[0.14em] text-primary-light/60">
                  Sugestão de Modelo
                </th>

                <th className="pb-3 text-right font-lora text-[11px] font-normal uppercase tracking-[0.14em] text-primary-light/60">
                  Opção de Reservar Presente
                </th>
              </tr>
            </thead>

            <tbody>
              {itemsQuery.isLoading ? (
                Array.from({ length: 4 }).map(
                  (_, index) => (
                    <tr
                      key={index}
                      className="border-b border-primary-light/10 last:border-0"
                    >
                      <td className="py-4 pr-4">
                        <div className="h-4 w-40 animate-pulse rounded-full bg-primary-light/10" />
                      </td>

                      <td className="py-4 pr-4">
                        <div className="h-4 w-32 animate-pulse rounded-full bg-primary-light/10" />
                      </td>

                      <td className="py-4">
                        <div className="ml-auto h-9 w-36 animate-pulse rounded-xl bg-primary-light/10" />
                      </td>
                    </tr>
                  ),
                )
              ) : itemsQuery.isError ? (
                <tr>
                  <td
                    colSpan={3}
                    className="py-10 text-center"
                  >
                    <div className="flex flex-col items-center gap-3">
                      <WarningCircleIcon
                        size={26}
                        className="text-primary-light/50"
                      />

                      <p className="font-lora text-sm text-primary-light/70">
                        Não foi possível carregar a lista de
                        presentes.
                      </p>

                      <button
                        type="button"
                        onClick={() => itemsQuery.refetch()}
                        className="rounded-xl bg-primary-dark/80 px-4 py-2 font-lora text-[11px] uppercase tracking-[0.08em] text-primary-light transition-all hover:bg-primary-dark"
                      >
                        Tentar novamente
                      </button>
                    </div>
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td
                    colSpan={3}
                    className="py-10 text-center"
                  >
                    <div className="flex flex-col items-center gap-3">
                      <GiftIcon
                        size={28}
                        className="text-primary-light/40"
                      />

                      <p className="font-lora text-sm text-primary-light/60">
                        Nenhum presente cadastrado ainda.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b border-primary-light/10 last:border-0"
                  >
                    <td className="py-4 pr-4 align-middle font-lora text-sm text-primary-light">
                      {item.name}
                    </td>

                    <td className="py-4 pr-4 align-middle font-lora text-sm font-light text-primary-light/70">
                      {item.suggestedModel}
                    </td>

                    <td className="py-4 text-right align-middle">
                      {item.reserved ? (
                        <span className="inline-flex items-center gap-2 rounded-xl bg-primary-dark/30 px-4 py-2 font-lora text-[11px] uppercase tracking-[0.08em] text-primary-light/55">
                          <CheckIcon size={15} />
                          Reservado
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedItem(item)
                          }
                          className="rounded-xl bg-primary-dark/80 px-4 py-2 font-lora text-[11px] uppercase tracking-[0.08em] text-primary-light transition-all hover:bg-primary-dark"
                        >
                          Reservar Presente
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </LiquidGlassWrapper>

      <ReserveGiftModal
        key={selectedItem?.id ?? "closed"}
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
      />
    </>
  );
}
