"use client";

import { WarningCircle, X } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

interface SeatingCapacityModalProps {
  open: boolean;
  currentCapacity: number;
  isLoading?: boolean;
  error?: string | null;
  onClose: () => void;
  onSubmit: (maxGuestsPerTable: number) => void;
}

export function SeatingCapacityModal({
  open,
  currentCapacity,
  isLoading = false,
  error = null,
  onClose,
  onSubmit,
}: SeatingCapacityModalProps) {
  const [value, setValue] = useState(
    String(currentCapacity),
  );

  const parsedValue = Number(value);
  const isValid =
    value.trim() !== "" &&
    Number.isInteger(parsedValue) &&
    parsedValue >= 1 &&
    parsedValue <= 200;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!isValid || isLoading) {
      return;
    }

    onSubmit(parsedValue);
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[80] bg-[#2c2925]/20 backdrop-blur-sm"
          />

          <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              transition={{
                duration: 0.25,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="w-full max-w-md rounded-[28px] border border-[#2c2925]/8 bg-[#f7f4ef] p-6 shadow-[0_30px_80px_rgba(44,41,37,0.15)] sm:p-7"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-[#6e4c12]">
                    Mapa de Mesas
                  </p>

                  <h2 className="mt-2 font-serif text-[28px] tracking-[-0.04em] text-[#2c2925]">
                    Capacidade por mesa
                  </h2>

                  <p className="mt-2 text-[12px] leading-5 text-[#2c2925]/50">
                    A capacidade máxima é aplicada a todas as mesas do mapa.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  disabled={isLoading}
                  aria-label="Fechar"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#2c2925]/35 transition-colors hover:bg-[#2c2925]/5 hover:text-[#2c2925]/70 disabled:pointer-events-none disabled:opacity-40"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="mt-7">
                <div>
                  <label
                    htmlFor="seating-max-guests"
                    className="mb-2 block text-[10px] font-medium uppercase tracking-[0.12em] text-[#2c2925]/45"
                  >
                    Máximo de convidados por mesa
                  </label>

                  <input
                    id="seating-max-guests"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={200}
                    step={1}
                    value={value}
                    onChange={(event) =>
                      setValue(event.target.value)
                    }
                    autoFocus
                    disabled={isLoading}
                    className="h-12 w-full rounded-xl border border-[#2c2925]/8 bg-white/70 px-4 text-sm text-[#2c2925] outline-none transition-all placeholder:text-[#2c2925]/25 focus:border-[#6e4c12]/30 focus:bg-white focus:ring-4 focus:ring-[#6e4c12]/5 disabled:opacity-50"
                  />
                </div>

                {error && (
                  <div className="mt-4 flex items-center gap-2 rounded-xl bg-[#8D4B42]/8 px-3 py-2 text-[11px] text-[#8D4B42]">
                    <WarningCircle size={15} weight="fill" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="mt-6 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={isLoading}
                    className="h-11 rounded-xl px-4 text-[11px] font-medium text-[#2c2925]/50 transition-colors hover:bg-[#2c2925]/5 hover:text-[#2c2925]/80 disabled:opacity-40"
                  >
                    Cancelar
                  </button>

                  <button
                    type="submit"
                    disabled={!isValid || isLoading}
                    className="h-11 rounded-xl bg-[#2c2925] px-5 text-[11px] font-medium text-white transition-all hover:bg-[#6e4c12] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {isLoading
                      ? "Salvando..."
                      : "Salvar capacidade"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
