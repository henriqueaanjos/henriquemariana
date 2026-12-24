"use client";

import { useMemo, useState } from "react";
import axios from "axios";
import {
  ArrowCounterClockwise,
  Check,
  Gift,
  MagnifyingGlass,
  PencilSimple,
  Plus,
  Trash,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import { motion } from "motion/react";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { AdminShell } from "@/src/components/admin/AdminShell";
import { AdminPageHeader } from "@/src/components/admin/AdminPageHeader";
import { ConfirmDeleteModal } from "@/src/components/admin/ConfirmDeleteModal";
import { GiftItemFormModal } from "@/src/components/admin/GiftItemFormModal";
import { GiftReserveModal } from "@/src/components/admin/GiftReserveModal";
import {
  cancelAdminGiftReservation,
  createAdminGiftItem,
  deleteAdminGiftItem,
  getAdminGiftItems,
  reserveAdminGiftItem,
  updateAdminGiftItem,
  type AdminGiftItem,
  type GiftItemPayload,
} from "@/src/services/admin-gifts";

function getErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.error;

    if (typeof message === "string" && message) {
      return message;
    }
  }

  return fallback;
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
    .format(date)
    .replace(".", "");
}

export default function GiftsAdminPage() {
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] =
    useState<AdminGiftItem | null>(null);
  const [formError, setFormError] = useState("");

  const [reserveTarget, setReserveTarget] =
    useState<AdminGiftItem | null>(null);
  const [reserveError, setReserveError] = useState("");

  const [cancelTarget, setCancelTarget] =
    useState<AdminGiftItem | null>(null);
  const [deleteTarget, setDeleteTarget] =
    useState<AdminGiftItem | null>(null);

  const [actionError, setActionError] = useState("");

  const itemsQuery = useQuery({
    queryKey: ["admin-gifts"],
    queryFn: getAdminGiftItems,
  });

  const items = useMemo(
    () => itemsQuery.data ?? [],
    [itemsQuery.data],
  );

  function invalidateItems() {
    queryClient.invalidateQueries({
      queryKey: ["admin-gifts"],
    });
  }

  const createMutation = useMutation({
    mutationFn: createAdminGiftItem,
    onSuccess: invalidateItems,
  });

  const updateMutation = useMutation({
    mutationFn: ({
      itemId,
      payload,
    }: {
      itemId: string;
      payload: GiftItemPayload;
    }) => updateAdminGiftItem(itemId, payload),
    onSuccess: invalidateItems,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteAdminGiftItem,
    onSuccess: invalidateItems,
  });

  const reserveMutation = useMutation({
    mutationFn: ({
      itemId,
      name,
    }: {
      itemId: string;
      name: string;
    }) => reserveAdminGiftItem(itemId, name),
    onSuccess: invalidateItems,
  });

  const cancelMutation = useMutation({
    mutationFn: cancelAdminGiftReservation,
    onSuccess: invalidateItems,
  });

  const filteredItems = useMemo(() => {
    const normalizedSearch = search.toLowerCase().trim();

    if (!normalizedSearch) {
      return items;
    }

    return items.filter((item) => {
      return (
        item.name.toLowerCase().includes(normalizedSearch) ||
        item.suggestedModel
          .toLowerCase()
          .includes(normalizedSearch) ||
        (item.reservedBy ?? "")
          .toLowerCase()
          .includes(normalizedSearch)
      );
    });
  }, [items, search]);

  const availableCount = items.filter(
    (item) => !item.reservedBy,
  ).length;

  const reservedCount = items.filter(
    (item) => Boolean(item.reservedBy),
  ).length;

  function openCreateModal() {
    setEditingItem(null);
    setFormError("");
    setFormOpen(true);
  }

  function openEditModal(item: AdminGiftItem) {
    setEditingItem(item);
    setFormError("");
    setFormOpen(true);
  }

  function closeFormModal() {
    if (
      createMutation.isPending ||
      updateMutation.isPending
    ) {
      return;
    }

    setFormOpen(false);
    setEditingItem(null);
    setFormError("");
  }

  async function handleFormSubmit(payload: GiftItemPayload) {
    setFormError("");

    try {
      if (editingItem) {
        await updateMutation.mutateAsync({
          itemId: editingItem.id,
          payload,
        });
      } else {
        await createMutation.mutateAsync(payload);
      }

      setFormOpen(false);
      setEditingItem(null);
    } catch (error) {
      setFormError(
        getErrorMessage(
          error,
          "Não foi possível salvar o presente.",
        ),
      );
    }
  }

  function openReserveModal(item: AdminGiftItem) {
    setReserveError("");
    setReserveTarget(item);
  }

  function closeReserveModal() {
    if (reserveMutation.isPending) {
      return;
    }

    setReserveTarget(null);
    setReserveError("");
  }

  async function handleReserve(name: string) {
    if (!reserveTarget) {
      return;
    }

    setReserveError("");

    try {
      await reserveMutation.mutateAsync({
        itemId: reserveTarget.id,
        name,
      });

      setReserveTarget(null);
    } catch (error) {
      setReserveError(
        getErrorMessage(
          error,
          "Não foi possível reservar o presente.",
        ),
      );
    }
  }

  function closeCancelModal() {
    if (cancelMutation.isPending) {
      return;
    }

    setCancelTarget(null);
  }

  async function handleCancelReservation() {
    if (!cancelTarget) {
      return;
    }

    setActionError("");

    try {
      await cancelMutation.mutateAsync(cancelTarget.id);
      setCancelTarget(null);
    } catch (error) {
      setActionError(
        getErrorMessage(
          error,
          "Não foi possível cancelar a reserva.",
        ),
      );
      setCancelTarget(null);
    }
  }

  function closeDeleteModal() {
    if (deleteMutation.isPending) {
      return;
    }

    setDeleteTarget(null);
  }

  async function handleDelete() {
    if (!deleteTarget) {
      return;
    }

    setActionError("");

    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      setDeleteTarget(null);
    } catch (error) {
      setActionError(
        getErrorMessage(
          error,
          "Não foi possível excluir o presente.",
        ),
      );
      setDeleteTarget(null);
    }
  }

  const isLoading = itemsQuery.isLoading;
  const isError = itemsQuery.isError;

  return (
    <AdminShell>
      <div className="space-y-7 pb-10">
        <AdminPageHeader
          eyebrow="Lista de Presentes"
          title="Presentes"
          description="Cadastre os presentes e modelos, acompanhe as reservas e gerencie cada item da lista."
          action={{
            label: "Novo presente",
            onClick: openCreateModal,
          }}
        />

        {/* Stats */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <GiftStat
            label="Presentes"
            value={items.length}
            detail="na lista"
            icon={<Gift size={19} />}
          />

          <GiftStat
            label="Disponíveis"
            value={availableCount}
            detail="para reservar"
            icon={<Check size={19} />}
            highlight
          />

          <GiftStat
            label="Reservados"
            value={reservedCount}
            detail="já reservados"
            icon={<Gift size={19} weight="fill" />}
          />
        </div>

        {actionError && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#8D4B42]/15 bg-[#8D4B42]/6 px-4 py-3 text-[11px] text-[#8D4B42]">
            <span className="flex items-center gap-2">
              <WarningCircle
                size={15}
                weight="fill"
              />
              {actionError}
            </span>

            <button
              type="button"
              onClick={() => setActionError("")}
              aria-label="Fechar aviso"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition hover:bg-[#8D4B42]/10"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* Toolbar */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full flex-1">
            <MagnifyingGlass
              size={17}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#2c2925]/35"
            />

            <input
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Buscar por produto, modelo ou responsável..."
              className="h-11 w-full rounded-full border border-[#2c2925]/8 bg-white/65 pl-11 pr-4 text-sm outline-none transition placeholder:text-[#2c2925]/30 focus:border-[#6e4c12]/30 focus:bg-white"
            />
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-[#2c2925] px-5 text-[11px] font-medium text-white transition hover:bg-[#6e4c12]"
          >
            <Plus size={15} />
            Adicionar presente
          </button>
        </div>

        {/* Lista */}
        <section className="overflow-hidden rounded-[28px] border border-[#2c2925]/7 bg-white/60">
          <div className="hidden border-b border-[#2c2925]/7 px-5 py-3 md:grid md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1.1fr)_200px] md:items-center md:gap-4">
            <span className="text-[9px] font-semibold uppercase tracking-[0.18em] text-[#2c2925]/35">
              Produto
            </span>

            <span className="text-[9px] font-semibold uppercase tracking-[0.18em] text-[#2c2925]/35">
              Sugestão de Modelo
            </span>

            <span className="text-[9px] font-semibold uppercase tracking-[0.18em] text-[#2c2925]/35">
              Reserva
            </span>

            <span className="text-right text-[9px] font-semibold uppercase tracking-[0.18em] text-[#2c2925]/35">
              Ações
            </span>
          </div>

          {isLoading ? (
            <GiftsSkeleton />
          ) : isError ? (
            <div className="flex min-h-75 flex-col items-center justify-center px-6 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-700">
                <Gift size={23} />
              </div>

              <h3 className="font-serif text-2xl text-[#2c2925]">
                Não foi possível carregar a lista
              </h3>

              <p className="mt-2 max-w-sm text-sm leading-6 text-[#2c2925]/40">
                Ocorreu um erro ao buscar os presentes.
                Tente novamente.
              </p>

              <button
                type="button"
                onClick={() => itemsQuery.refetch()}
                className="mt-5 rounded-full bg-[#2c2925] px-5 py-2.5 text-[11px] font-medium text-white transition hover:bg-[#2c2925]/90"
              >
                Tentar novamente
              </button>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="flex min-h-75 flex-col items-center justify-center px-6 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#2c2925]/5 text-[#2c2925]/35">
                <Gift size={23} />
              </div>

              <h3 className="font-serif text-2xl text-[#2c2925]">
                {items.length === 0
                  ? "Nenhum presente cadastrado"
                  : "Nenhum presente encontrado"}
              </h3>

              <p className="mt-2 max-w-sm text-sm leading-6 text-[#2c2925]/40">
                {items.length === 0
                  ? "Cadastre o primeiro presente para montar a lista."
                  : "Não encontramos presentes para o termo utilizado."}
              </p>

              {items.length === 0 && (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="mt-5 flex items-center gap-2 rounded-full bg-[#2c2925] px-5 py-2.5 text-[11px] font-medium text-white transition hover:bg-[#6e4c12]"
                >
                  <Plus size={14} />
                  Adicionar presente
                </button>
              )}
            </div>
          ) : (
            <div>
              {filteredItems.map((item, index) => {
                const isReserved = Boolean(item.reservedBy);

                return (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{
                      opacity: 0,
                      y: 8,
                    }}
                    animate={{
                      opacity: 1,
                      y: 0,
                    }}
                    transition={{
                      delay: index * 0.02,
                    }}
                    className="border-b border-[#2c2925]/6 px-4 py-4 last:border-0 sm:px-5"
                  >
                    <div className="flex flex-col gap-4 md:grid md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1.1fr)_200px] md:items-center md:gap-4">
                      {/* Produto */}
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[#6e4c12]/8 text-[#6e4c12]">
                          <Gift
                            size={19}
                            weight="duotone"
                          />
                        </span>

                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-[#2c2925]">
                            {item.name}
                          </p>

                          <p className="mt-0.5 truncate text-[11px] text-[#2c2925]/40 md:hidden">
                            {item.suggestedModel}
                          </p>
                        </div>
                      </div>

                      {/* Modelo */}
                      <div className="hidden min-w-0 md:block">
                        <p className="truncate text-[12px] text-[#2c2925]/55">
                          {item.suggestedModel}
                        </p>
                      </div>

                      {/* Reserva */}
                      <div className="min-w-0">
                        {isReserved ? (
                          <div className="flex flex-col items-start gap-0.5">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#d9b982]/20 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-wider text-[#6e4c12]">
                              <Check
                                size={11}
                                weight="bold"
                              />
                              Reservado
                            </span>

                            <p className="mt-1 max-w-full truncate text-[12px] font-medium text-[#2c2925]/70">
                              {item.reservedBy}
                            </p>

                            {item.reservedAt && (
                              <p className="text-[10px] text-[#2c2925]/35">
                                {formatDate(item.reservedAt)}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2c2925]/[0.05] px-2.5 py-1 text-[9px] font-semibold uppercase tracking-wider text-[#2c2925]/45">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#6e4c12]/50" />
                            Disponível
                          </span>
                        )}
                      </div>

                      {/* Ações */}
                      <div className="flex items-center gap-1 md:justify-end">
                        {isReserved ? (
                          <button
                            type="button"
                            onClick={() =>
                              setCancelTarget(item)
                            }
                            disabled={cancelMutation.isPending}
                            className="flex h-9 items-center gap-1.5 rounded-full border border-red-900/10 bg-red-50 px-3 text-[10px] font-medium text-red-800 transition hover:bg-red-100 disabled:opacity-40"
                          >
                            <ArrowCounterClockwise
                              size={14}
                            />
                            Cancelar reserva
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              openReserveModal(item)
                            }
                            disabled={reserveMutation.isPending}
                            className="flex h-9 items-center gap-1.5 rounded-full border border-[#6e4c12]/15 bg-[#6e4c12]/8 px-3 text-[10px] font-medium text-[#6e4c12] transition hover:bg-[#6e4c12]/15 disabled:opacity-40"
                          >
                            <Gift size={14} />
                            Reservar
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            openEditModal(item)
                          }
                          aria-label={`Editar ${item.name}`}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#2c2925]/30 transition hover:bg-[#2c2925]/5 hover:text-[#2c2925]"
                        >
                          <PencilSimple size={16} />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setDeleteTarget(item)
                          }
                          aria-label={`Excluir ${item.name}`}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#2c2925]/30 transition hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash size={16} />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </section>

        <p className="text-center text-[10px] uppercase tracking-[0.18em] text-[#2c2925]/25">
          Os nomes de quem reservou ficam visíveis apenas nesta
          área administrativa
        </p>
      </div>

      {/* Criar / Editar */}
      <GiftItemFormModal
        key={`${formOpen ? "open" : "closed"}-${editingItem?.id ?? "new"}`}
        open={formOpen}
        item={editingItem}
        isLoading={
          createMutation.isPending ||
          updateMutation.isPending
        }
        error={formError}
        onClose={closeFormModal}
        onSubmit={handleFormSubmit}
      />

      {/* Reservar como admin */}
      <GiftReserveModal
        key={reserveTarget?.id ?? "closed"}
        open={Boolean(reserveTarget)}
        itemName={reserveTarget?.name}
        isLoading={reserveMutation.isPending}
        error={reserveError}
        onClose={closeReserveModal}
        onSubmit={handleReserve}
      />

      {/* Cancelar reserva */}
      <ConfirmDeleteModal
        open={Boolean(cancelTarget)}
        title="Cancelar reserva?"
        confirmLabel="Cancelar reserva"
        confirmIcon={<ArrowCounterClockwise size={15} />}
        loadingLabel="Cancelando..."
        description={
          cancelTarget
            ? `A reserva de "${cancelTarget.reservedBy ?? ""}" para "${cancelTarget.name}" será cancelada e o presente ficará disponível novamente.`
            : ""
        }
        isLoading={cancelMutation.isPending}
        onClose={closeCancelModal}
        onConfirm={handleCancelReservation}
      />

      {/* Excluir presente */}
      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Excluir presente?"
        description={
          deleteTarget
            ? `O presente "${deleteTarget.name}" será removido permanentemente da lista.`
            : ""
        }
        isLoading={deleteMutation.isPending}
        onClose={closeDeleteModal}
        onConfirm={handleDelete}
      />
    </AdminShell>
  );
}

function GiftStat({
  label,
  value,
  detail,
  icon,
  highlight = false,
}: {
  label: string;
  value: string | number;
  detail: string;
  icon: React.ReactNode;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-[22px] border p-5 ${
        highlight
          ? "border-[#d9b982]/25 bg-[#d9b982]/10"
          : "border-[#2c2925]/7 bg-white/60"
      }`}
    >
      <div className="mb-5 flex items-center justify-between">
        <span className="text-[9px] font-semibold uppercase tracking-[0.18em] text-[#2c2925]/35">
          {label}
        </span>

        <span
          className={
            highlight
              ? "text-[#6e4c12]"
              : "text-[#6e4c12]/65"
          }
        >
          {icon}
        </span>
      </div>

      <p className="font-serif text-3xl tracking-[-0.04em] text-[#2c2925]">
        {value}
      </p>

      <p className="mt-1 text-[11px] text-[#2c2925]/35">
        {detail}
      </p>
    </div>
  );
}

function GiftsSkeleton() {
  return (
    <div>
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="flex items-center gap-4 border-b border-[#2c2925]/6 px-4 py-4 last:border-0 sm:px-5"
        >
          <div className="h-11 w-11 shrink-0 animate-pulse rounded-[14px] bg-[#2c2925]/5" />

          <div className="min-w-0 flex-1">
            <div className="h-4 w-36 animate-pulse rounded-full bg-[#2c2925]/5" />

            <div className="mt-2 h-3 w-24 animate-pulse rounded-full bg-[#2c2925]/5" />
          </div>

          <div className="hidden h-4 w-32 animate-pulse rounded-full bg-[#2c2925]/5 md:block" />

          <div className="h-6 w-20 animate-pulse rounded-full bg-[#2c2925]/5" />
        </div>
      ))}
    </div>
  );
}
