"use client";

import axios from "axios";
import { useState } from "react";
import {
  CheckIcon,
  GiftIcon,
  SpinnerIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { Modal } from "../Modal";
import {
  reserveGiftItem,
  type GiftItem,
} from "@/src/services/gifts";

interface ReserveGiftModalProps {
  item: GiftItem | null;
  onClose: () => void;
}

export function ReserveGiftModal({
  item,
  onClose,
}: ReserveGiftModalProps) {
  const queryClient = useQueryClient();

  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [reservedName, setReservedName] = useState("");

  const reserveMutation = useMutation({
    mutationFn: ({
      itemId,
      guestName,
    }: {
      itemId: string;
      guestName: string;
    }) => reserveGiftItem(itemId, guestName),

    onSuccess: (_, variables) => {
      setReservedName(variables.guestName);
      setError("");
      queryClient.invalidateQueries({
        queryKey: ["gift-items"],
      });
    },

    onError: (mutationError) => {
      if (axios.isAxiosError(mutationError)) {
        const message =
          mutationError.response?.data?.error;

        if (typeof message === "string" && message) {
          setError(message);
          return;
        }
      }

      setError(
        "Não foi possível reservar o presente. Tente novamente.",
      );
    },
  });

  function handleClose() {
    if (reserveMutation.isPending) {
      return;
    }

    onClose();
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!item) {
      return;
    }

    const trimmedName = name.trim();

    if (!trimmedName) {
      setError("Digite seu nome para reservar o presente.");
      return;
    }

    setError("");
    reserveMutation.mutate({
      itemId: item.id,
      guestName: trimmedName,
    });
  }

  return (
    <Modal
      isOpen={Boolean(item)}
      onClose={handleClose}
    >
      {reservedName ? (
        <div className="flex h-full w-full flex-col items-center justify-center gap-4 overflow-y-auto p-4 text-center sm:gap-5 sm:p-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 sm:h-14 sm:w-14">
            <CheckIcon
              size={28}
              className="text-primary-dark"
            />
          </div>

          <div className="flex flex-col items-center gap-2">
            <div className="border-b-2 border-primary px-2 pb-1">
              <h2 className="font-cormorant text-2xl uppercase text-primary-light">
                Presente reservado!
              </h2>
            </div>

            <p className="max-w-xs text-center font-lora text-sm font-light leading-relaxed text-primary-light/60">
              Muito obrigado, {reservedName}! Seu nome foi
              registrado para a reserva de{" "}
              <span className="text-primary-light/85">
                {item?.name}
              </span>
              .
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="flex h-12 w-full max-w-xs items-center justify-center rounded-2xl bg-primary-dark/80 px-5 font-lora text-xs uppercase tracking-[0.08em] text-primary-light transition-all hover:bg-primary-dark"
          >
            Fechar
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="flex h-full w-full flex-col items-center justify-center gap-4 overflow-y-auto p-4 sm:gap-6 sm:p-6"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 sm:h-14 sm:w-14">
            <GiftIcon
              size={28}
              className="text-primary-dark"
            />
          </div>

          <div className="mb-2 flex flex-col items-center gap-2 sm:mb-6">
            <div className="border-b-2 border-primary px-2 pb-1">
              <h2 className="font-cormorant text-2xl uppercase text-primary-light">
                Reservar Presente
              </h2>
            </div>

            <p className="max-w-xs text-center font-lora text-sm font-light leading-relaxed text-primary-light/60">
              Informe o seu nome para reservar{" "}
              <span className="text-primary-light/85">
                {item?.name}
              </span>
              . Seu nome não aparece na lista pública.
            </p>
          </div>

          <div className="w-full max-w-xs">
            <label
              htmlFor="gift-reserved-by"
              className="mb-2 block text-center font-lora text-[11px] uppercase tracking-[0.14em] text-primary-light/50"
            >
              Seu nome
            </label>

            <input
              id="gift-reserved-by"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setError("");
              }}
              placeholder="Digite seu nome completo"
              disabled={reserveMutation.isPending}
              autoFocus
              className="h-14 w-full rounded-2xl border border-primary-light/10 bg-primary-light/5 px-5 text-center font-lora text-base text-primary-light outline-none transition-all placeholder:text-primary-light/20 focus:border-primary/50 focus:bg-white/50 disabled:opacity-50"
            />

            {error && (
              <div className="mt-3 flex items-center justify-center gap-2 text-center text-xs text-red-700/80">
                <WarningCircleIcon
                  size={15}
                  weight="fill"
                />
                <span>{error}</span>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={reserveMutation.isPending}
            className="flex h-12 w-full max-w-xs items-center justify-center gap-2 rounded-2xl bg-primary-dark/80 px-5 font-lora text-xs uppercase tracking-[0.08em] text-primary-light transition-all hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            {reserveMutation.isPending ? (
              <>
                <SpinnerIcon
                  size={18}
                  className="animate-spin"
                />
                <span>Reservando...</span>
              </>
            ) : (
              <>
                <GiftIcon size={18} />
                <span>Confirmar reserva</span>
              </>
            )}
          </button>
        </form>
      )}
    </Modal>
  );
}
