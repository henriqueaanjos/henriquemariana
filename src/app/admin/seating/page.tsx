"use client";

import { useMemo, useState } from "react";
import axios from "axios";
import {
  Armchair,
  FilePdf,
  MapTrifold,
  PencilSimple,
  Rows,
  UsersThree,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import { motion } from "motion/react";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { AdminPageHeader } from "@/src/components/admin/AdminPageHeader";
import { AdminShell } from "@/src/components/admin/AdminShell";
import { ConfirmDeleteModal } from "@/src/components/admin/ConfirmDeleteModal";
import { SeatingCanvas } from "@/src/components/admin/SeatingCanvas";
import { SeatingCapacityModal } from "@/src/components/admin/SeatingCapacityModal";
import { SeatingGuestPanel } from "@/src/components/admin/SeatingGuestPanel";
import { SeatingTableFormModal } from "@/src/components/admin/SeatingTableFormModal";
import { SeatingTableView } from "@/src/components/admin/SeatingTableView";
import {
  exportSeatingMapPdf,
  exportSeatingTablePdf,
} from "@/src/libs/seating-pdf";
import {
  assignAdminSeatingGuest,
  createAdminSeatingTable,
  deleteAdminSeatingTable,
  getAdminSeatingData,
  updateAdminSeatingSettings,
  updateAdminSeatingTable,
  type AdminSeatingData,
  type AdminSeatingTable,
  type SeatingTablePayload,
} from "@/src/services/admin-seating";

const SEATING_QUERY_KEY = ["admin-seating"] as const;

function getErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.error;

    if (typeof message === "string" && message) {
      return message;
    }
  }

  return fallback;
}

function SeatingStat({
  label,
  value,
  detail,
  icon,
  highlight = false,
  action,
}: {
  label: string;
  value: string | number;
  detail: string;
  icon: React.ReactNode;
  highlight?: boolean;
  action?: {
    label: string;
    onClick: () => void;
  };
}) {
  return (
    <div
      className={[
        "rounded-[22px] border p-5",
        highlight
          ? "border-[#d9b982]/25 bg-[#d9b982]/10"
          : "border-[#2c2925]/7 bg-white/60",
      ].join(" ")}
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

      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="font-serif text-3xl tracking-[-0.04em] text-[#2c2925]">
            {value}
          </p>

          <p className="mt-1 truncate text-[11px] text-[#2c2925]/35">
            {detail}
          </p>
        </div>

        {action && (
          <button
            type="button"
            onClick={action.onClick}
            className="flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-[#6e4c12]/15 bg-white/60 px-3 text-[10px] font-medium text-[#6e4c12] transition hover:bg-white"
          >
            <PencilSimple size={12} />
            {action.label}
          </button>
        )}
      </div>
    </div>
  );
}

function SeatingSkeleton() {
  return (
    <div className="animate-pulse space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-32 rounded-[22px] bg-[#2c2925]/5"
          />
        ))}
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="h-10 w-52 rounded-full bg-[#2c2925]/5" />
        <div className="h-10 w-64 rounded-full bg-[#2c2925]/5" />
      </div>

      <div className="grid gap-5 xl:grid-cols-[360px_minmax(0,1fr)]">
        <div className="h-[560px] rounded-[28px] bg-[#2c2925]/5" />
        <div className="h-[560px] rounded-[28px] bg-[#2c2925]/5" />
      </div>
    </div>
  );
}

export default function SeatingAdminPage() {
  const queryClient = useQueryClient();

  const [view, setView] = useState<"map" | "table">("map");
  const [selectedGuestId, setSelectedGuestId] =
    useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  const [tableModalOpen, setTableModalOpen] = useState(false);
  const [editingTable, setEditingTable] =
    useState<AdminSeatingTable | null>(null);
  const [tableModalKey, setTableModalKey] = useState(0);
  const [tableModalError, setTableModalError] =
    useState("");

  const [capacityModalOpen, setCapacityModalOpen] =
    useState(false);
  const [capacityModalKey, setCapacityModalKey] =
    useState(0);
  const [capacityError, setCapacityError] = useState("");

  const [deleteTarget, setDeleteTarget] =
    useState<AdminSeatingTable | null>(null);

  const seatingQuery = useQuery({
    queryKey: SEATING_QUERY_KEY,
    queryFn: getAdminSeatingData,
  });

  const data = seatingQuery.data;

  const tables = useMemo(
    () => data?.tables ?? [],
    [data],
  );
  const guests = useMemo(
    () => data?.guests ?? [],
    [data],
  );
  const maxGuests = data?.settings.maxGuestsPerTable ?? 10;

  const validTableNumbers = useMemo(
    () => new Set(tables.map((table) => table.number)),
    [tables],
  );

  const seatedCount = guests.filter(
    (guest) =>
      guest.numMesa !== null &&
      validTableNumbers.has(guest.numMesa),
  ).length;
  const unseatedCount = guests.length - seatedCount;

  const createTableMutation = useMutation({
    mutationFn: createAdminSeatingTable,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: SEATING_QUERY_KEY,
      });
    },
  });

  const updateTableMutation = useMutation({
    mutationFn: ({
      tableId,
      payload,
    }: {
      tableId: string;
      payload: Partial<SeatingTablePayload>;
    }) => updateAdminSeatingTable(tableId, payload),
    onMutate: ({ tableId, payload }) => {
      if (
        payload.positionX === undefined &&
        payload.positionY === undefined
      ) {
        return undefined;
      }

      void queryClient.cancelQueries({
        queryKey: SEATING_QUERY_KEY,
      });

      const previous =
        queryClient.getQueryData<AdminSeatingData>(
          SEATING_QUERY_KEY,
        );

      queryClient.setQueryData<AdminSeatingData>(
        SEATING_QUERY_KEY,
        (current) => {
          if (!current) return current;

          return {
            ...current,
            tables: current.tables.map((table) =>
              table.id === tableId
                ? {
                    ...table,
                    positionX:
                      payload.positionX ?? table.positionX,
                    positionY:
                      payload.positionY ?? table.positionY,
                  }
                : table,
            ),
          };
        },
      );

      return { previous };
    },
    onError: (error, variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(
          SEATING_QUERY_KEY,
          context.previous,
        );
      }

      setActionError(
        getErrorMessage(
          error,
          variables.payload.number !== undefined
            ? "Não foi possível atualizar a mesa."
            : "Não foi possível mover a mesa.",
        ),
      );
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: SEATING_QUERY_KEY,
      });
    },
  });

  const deleteTableMutation = useMutation({
    mutationFn: deleteAdminSeatingTable,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: SEATING_QUERY_KEY,
      });
    },
  });

  const capacityMutation = useMutation({
    mutationFn: updateAdminSeatingSettings,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: SEATING_QUERY_KEY,
      });
    },
  });

  const assignGuestMutation = useMutation({
    mutationFn: ({
      guestId,
      numMesa,
    }: {
      guestId: string;
      numMesa: number | null;
    }) => assignAdminSeatingGuest(guestId, numMesa),
    onMutate: ({ guestId, numMesa }) => {
      void queryClient.cancelQueries({
        queryKey: SEATING_QUERY_KEY,
      });

      const previous =
        queryClient.getQueryData<AdminSeatingData>(
          SEATING_QUERY_KEY,
        );

      queryClient.setQueryData<AdminSeatingData>(
        SEATING_QUERY_KEY,
        (current) => {
          if (!current) return current;

          return {
            ...current,
            guests: current.guests.map((guest) =>
              guest.id === guestId
                ? { ...guest, numMesa }
                : guest,
            ),
          };
        },
      );

      return { previous };
    },
    onError: (error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(
          SEATING_QUERY_KEY,
          context.previous,
        );
      }

      setActionError(
        getErrorMessage(
          error,
          "Não foi possível acomodar o convidado.",
        ),
      );
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: SEATING_QUERY_KEY,
      });
    },
  });

  function openCreateTableModal() {
    setEditingTable(null);
    setTableModalError("");
    setTableModalKey((key) => key + 1);
    setTableModalOpen(true);
  }

  function openEditTableModal(table: AdminSeatingTable) {
    setEditingTable(table);
    setTableModalError("");
    setTableModalKey((key) => key + 1);
    setTableModalOpen(true);
  }

  function closeTableModal() {
    if (
      createTableMutation.isPending ||
      updateTableMutation.isPending
    ) {
      return;
    }

    setTableModalOpen(false);
    setEditingTable(null);
    setTableModalError("");
  }

  async function handleTableSubmit(number: number) {
    setTableModalError("");

    try {
      if (editingTable) {
        await updateTableMutation.mutateAsync({
          tableId: editingTable.id,
          payload: { number },
        });
      } else {
        await createTableMutation.mutateAsync({
          number,
        });
      }

      setTableModalOpen(false);
      setEditingTable(null);
    } catch (error) {
      setTableModalError(
        getErrorMessage(
          error,
          "Não foi possível salvar a mesa.",
        ),
      );
    }
  }

  function openCapacityModal() {
    setCapacityError("");
    setCapacityModalKey((key) => key + 1);
    setCapacityModalOpen(true);
  }

  function closeCapacityModal() {
    if (capacityMutation.isPending) {
      return;
    }

    setCapacityModalOpen(false);
    setCapacityError("");
  }

  async function handleCapacitySubmit(
    value: number,
  ) {
    setCapacityError("");

    try {
      await capacityMutation.mutateAsync(value);
      setCapacityModalOpen(false);
    } catch (error) {
      setCapacityError(
        getErrorMessage(
          error,
          "Não foi possível atualizar a capacidade.",
        ),
      );
    }
  }

  function closeDeleteModal() {
    if (deleteTableMutation.isPending) {
      return;
    }

    setDeleteTarget(null);
  }

  async function handleDeleteTable() {
    if (!deleteTarget) return;

    setActionError("");

    try {
      await deleteTableMutation.mutateAsync(
        deleteTarget.id,
      );
      setDeleteTarget(null);
    } catch (error) {
      setActionError(
        getErrorMessage(
          error,
          "Não foi possível excluir a mesa.",
        ),
      );
      setDeleteTarget(null);
    }
  }

  function handleSelectGuest(guestId: string) {
    setSelectedGuestId((current) =>
      current === guestId ? null : guestId,
    );
  }

  function handleAssignGuest(
    guestId: string,
    tableNumber: number,
  ) {
    const guest = guests.find((item) => item.id === guestId);

    if (!guest) return;

    if (guest.numMesa === tableNumber) {
      setSelectedGuestId(null);
      return;
    }

    const occupancy = guests.filter(
      (item) =>
        item.numMesa === tableNumber &&
        item.id !== guestId,
    ).length;

    if (occupancy >= maxGuests) {
      setActionError(
        `A mesa ${tableNumber} já está cheia (${occupancy}/${maxGuests}).`,
      );
      return;
    }

    setActionError("");
    setSelectedGuestId(null);
    assignGuestMutation.mutate({
      guestId,
      numMesa: tableNumber,
    });
  }

  function handleUnassignGuest(guestId: string) {
    setActionError("");
    assignGuestMutation.mutate({
      guestId,
      numMesa: null,
    });
  }

  function handleMoveTable(
    tableId: string,
    positionX: number,
    positionY: number,
  ) {
    setActionError("");
    updateTableMutation.mutate({
      tableId,
      payload: {
        positionX: Math.round(positionX * 100) / 100,
        positionY: Math.round(positionY * 100) / 100,
      },
    });
  }

  function handleExportMapPdf() {
    if (!data) return;

    try {
      exportSeatingMapPdf(data);
    } catch (error) {
      console.error("Erro ao exportar mapa em PDF:", error);
      setActionError(
        "Não foi possível gerar o PDF do mapa.",
      );
    }
  }

  function handleExportTablePdf() {
    if (!data) return;

    try {
      exportSeatingTablePdf(data);
    } catch (error) {
      console.error(
        "Erro ao exportar tabela em PDF:",
        error,
      );
      setActionError(
        "Não foi possível gerar o PDF da tabela.",
      );
    }
  }

  const isLoading = seatingQuery.isLoading;
  const isError = seatingQuery.isError;

  return (
    <AdminShell>
      <div className="space-y-7 pb-10">
        <AdminPageHeader
          eyebrow="Mapa de Mesas"
          title="Mapa de Mesas"
          description="Monte o mapa dos convidados, defina a capacidade das mesas, arraste para posicionar e exporte o resultado em PDF."
          action={{
            label: "Nova mesa",
            onClick: openCreateTableModal,
          }}
        />

        {isLoading ? (
          <SeatingSkeleton />
        ) : isError ? (
          <div className="flex min-h-[420px] flex-col items-center justify-center rounded-[28px] border border-[#2c2925]/7 bg-white/60 px-6 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#8D4B42]/8 text-[#8D4B42]">
              <WarningCircle
                size={26}
                weight="duotone"
              />
            </div>

            <h2 className="font-serif text-2xl text-[#2c2925]">
              Não foi possível carregar o mapa
            </h2>

            <p className="mt-2 max-w-sm text-sm leading-6 text-[#2c2925]/45">
              Ocorreu um erro ao buscar as mesas e os convidados. Tente novamente.
            </p>

            <button
              type="button"
              onClick={() => seatingQuery.refetch()}
              className="mt-5 rounded-full bg-[#2c2925] px-5 py-2.5 text-[11px] font-medium text-white transition hover:bg-[#6e4c12]"
            >
              Tentar novamente
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <SeatingStat
                label="Mesas"
                value={tables.length}
                detail={
                  tables.length === 1
                    ? "mesa no mapa"
                    : "mesas no mapa"
                }
                icon={<Armchair size={19} weight="duotone" />}
              />

              <SeatingStat
                label="Capacidade por mesa"
                value={maxGuests}
                detail="convidados por mesa"
                icon={<UsersThree size={19} weight="duotone" />}
                highlight
                action={{
                  label: "Alterar",
                  onClick: openCapacityModal,
                }}
              />

              <SeatingStat
                label="Sentados"
                value={seatedCount}
                detail={`de ${guests.length} convidados`}
                icon={<Armchair size={19} weight="fill" />}
              />

              <SeatingStat
                label="Sem mesa"
                value={unseatedCount}
                detail="confirmados e pendentes"
                icon={<UsersThree size={19} />}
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

            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="inline-flex w-fit rounded-full border border-[#2c2925]/8 bg-white/65 p-1">
                <button
                  type="button"
                  onClick={() => setView("map")}
                  className={[
                    "relative flex h-9 items-center gap-2 rounded-full px-4 text-[11px] font-medium transition-colors",
                    view === "map"
                      ? "bg-[#2c2925] text-white"
                      : "text-[#2c2925]/45 hover:text-[#2c2925]",
                  ].join(" ")}
                >
                  <MapTrifold size={15} />
                  Mapa gráfico
                </button>

                <button
                  type="button"
                  onClick={() => setView("table")}
                  className={[
                    "relative flex h-9 items-center gap-2 rounded-full px-4 text-[11px] font-medium transition-colors",
                    view === "table"
                      ? "bg-[#2c2925] text-white"
                      : "text-[#2c2925]/45 hover:text-[#2c2925]",
                  ].join(" ")}
                >
                  <Rows size={15} />
                  Tabela
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={handleExportMapPdf}
                  disabled={!data}
                  className="flex h-10 items-center gap-2 rounded-full border border-[#2c2925]/10 bg-white/60 px-4 text-[11px] font-medium text-[#2c2925]/70 transition hover:border-[#6e4c12]/25 hover:bg-white hover:text-[#6e4c12] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <FilePdf size={15} />
                  PDF do mapa
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={handleExportTablePdf}
                  disabled={!data}
                  className="flex h-10 items-center gap-2 rounded-full border border-[#2c2925]/10 bg-white/60 px-4 text-[11px] font-medium text-[#2c2925]/70 transition hover:border-[#6e4c12]/25 hover:bg-white hover:text-[#6e4c12] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <FilePdf size={15} />
                  PDF da tabela
                </motion.button>
              </div>
            </div>

            {view === "map" ? (
              <div className="grid gap-5 xl:grid-cols-[360px_minmax(0,1fr)]">
                <SeatingGuestPanel
                  guests={guests}
                  selectedGuestId={selectedGuestId}
                  onSelectGuest={handleSelectGuest}
                  onUnassignGuest={handleUnassignGuest}
                />

                <SeatingCanvas
                  tables={tables}
                  guests={guests}
                  maxGuests={maxGuests}
                  selectedGuestId={selectedGuestId}
                  onAssignGuest={handleAssignGuest}
                  onUnassignGuest={handleUnassignGuest}
                  onMoveTable={handleMoveTable}
                  onEditTable={openEditTableModal}
                  onDeleteTable={setDeleteTarget}
                  onCreateTable={openCreateTableModal}
                />
              </div>
            ) : (
              <SeatingTableView
                tables={tables}
                guests={guests}
                maxGuests={maxGuests}
              />
            )}
          </>
        )}

        <SeatingTableFormModal
          key={`table-modal-${tableModalKey}`}
          open={tableModalOpen}
          tableNumber={editingTable?.number ?? null}
          isLoading={
            createTableMutation.isPending ||
            updateTableMutation.isPending
          }
          error={tableModalError}
          onClose={closeTableModal}
          onSubmit={handleTableSubmit}
        />

        <SeatingCapacityModal
          key={`capacity-modal-${capacityModalKey}`}
          open={capacityModalOpen}
          currentCapacity={maxGuests}
          isLoading={capacityMutation.isPending}
          error={capacityError}
          onClose={closeCapacityModal}
          onSubmit={handleCapacitySubmit}
        />

        <ConfirmDeleteModal
          open={Boolean(deleteTarget)}
          title={`Excluir mesa ${deleteTarget?.number ?? ""}`}
          description="Os convidados sentados nesta mesa voltarão para a lista de convidados sem mesa. Esta ação não pode ser desfeita."
          confirmLabel="Excluir mesa"
          loadingLabel="Excluindo..."
          isLoading={deleteTableMutation.isPending}
          onClose={closeDeleteModal}
          onConfirm={handleDeleteTable}
        />
      </div>
    </AdminShell>
  );
}
