"use client";

import { WarningCircle, X } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

interface SeatingTableFormModalProps {
  open: boolean;
  tableNumber?: number | null;
  isLoading?: boolean;
  error?: string | null;
  onClose: () => void;
  onSubmit: (number: number) => void;
}

export function SeatingTableFormModal({
  open,
  tableNumber = null,
  isLoading = false,
  error = null,
  onClose,
  onSubmit,
}: SeatingTableFormModalProps) {
  const [value, setValue] = useState(
    tableNumber ? String(tableNumber) : "",
  );

  const isEditing = tableNumber !== null;
  const parsedNumber = Number(value);
  const isValid =
    value.trim() !== "" &&
    Number.isInteger(parsedNumber) &&
    parsedNumber >= 1 &&
    parsedNumber <= 999;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!isValid || isLoading) {
      return;
    }

    onSubmit(parsedNumber);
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
                    {isEditing
                      ? "Editar número da mesa"
                      : "Nova mesa"}
                  </h2>

                  <p className="mt-2 text-[12px] leading-5 text-[#2c2925]/50">
                    {isEditing
                      ? "Ao alterar o número, os convidados sentados nesta mesa são atualizados automaticamente."
                      : "Informe o número da mesa. Ela será posicionada no mapa e poderá ser arrastada."}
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
                    htmlFor="seating-table-number"
                    className="mb-2 block text-[10px] font-medium uppercase tracking-[0.12em] text-[#2c2925]/45"
                  >
                    Número da mesa
                  </label>

                  <input
                    id="seating-table-number"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={999}
                    step={1}
                    value={value}
                    onChange={(event) =>
                      setValue(event.target.value)
                    }
                    placeholder="Ex.: 1"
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
                      : isEditing
                        ? "Salvar alterações"
                        : "Criar mesa"}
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
