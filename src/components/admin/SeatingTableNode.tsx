"use client";

import {
  Armchair,
  PencilSimple,
  Trash,
  X,
} from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";

import type {
  AdminSeatingGuest,
  AdminSeatingTable,
} from "@/src/services/admin-seating";
import {
  toSeatingPosition,
  toSeatingWorldPoint,
} from "./seating-coordinates";

interface SeatingTableNodeProps {
  table: AdminSeatingTable;
  guests: AdminSeatingGuest[];
  maxGuests: number;
  selectedGuestId: string | null;
  originX: number;
  originY: number;
  zoom: number;
  onMoveStart: () => void;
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
}

export function SeatingTableNode({
  table,
  guests,
  maxGuests,
  selectedGuestId,
  originX,
  originY,
  zoom,
  onMoveStart,
  onAssignGuest,
  onUnassignGuest,
  onMoveTable,
  onEditTable,
  onDeleteTable,
}: SeatingTableNodeProps) {
  const [dragWorldPosition, setDragWorldPosition] =
    useState<{
      x: number;
      y: number;
    } | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const dragRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startWorldX: number;
    startWorldY: number;
    lastWorldX: number;
    lastWorldY: number;
    moved: boolean;
    zoom: number;
  } | null>(null);
  const didDragRef = useRef(false);

  const tableWorldPoint = dragWorldPosition ?? toSeatingWorldPoint(
    table.positionX,
    table.positionY,
  );
  const positionX = tableWorldPoint.x - originX;
  const positionY = tableWorldPoint.y - originY;

  const occupancy = guests.length;
  const isOverCapacity = occupancy > maxGuests;
  const isFull = occupancy >= maxGuests;
  const isDragging = dragWorldPosition !== null;

  const occupancyPercent = Math.min(
    100,
    maxGuests > 0 ? (occupancy / maxGuests) * 100 : 0,
  );

  function handlePointerDown(
    event: React.PointerEvent<HTMLDivElement>,
  ) {
    if (event.button !== 0) return;

    if (
      (event.target as HTMLElement).closest(
        "[data-no-drag]",
      )
    ) {
      return;
    }

    const startWorldPoint = toSeatingWorldPoint(
      table.positionX,
      table.positionY,
    );

    didDragRef.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startWorldX: startWorldPoint.x,
      startWorldY: startWorldPoint.y,
      lastWorldX: startWorldPoint.x,
      lastWorldY: startWorldPoint.y,
      moved: false,
      zoom,
    };
    onMoveStart();
    event.preventDefault();
  }

  function handlePointerMove(
    event: React.PointerEvent<HTMLDivElement>,
  ) {
    const drag = dragRef.current;

    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }

    const dx = event.clientX - drag.startClientX;
    const dy = event.clientY - drag.startClientY;

    if (!drag.moved && Math.hypot(dx, dy) < 4) {
      return;
    }

    drag.moved = true;

    const nextWorldX =
      drag.startWorldX + dx / drag.zoom;
    const nextWorldY =
      drag.startWorldY + dy / drag.zoom;

    drag.lastWorldX = nextWorldX;
    drag.lastWorldY = nextWorldY;
    setDragWorldPosition({
      x: nextWorldX,
      y: nextWorldY,
    });
  }

  function finishDrag(
    event: React.PointerEvent<HTMLDivElement>,
  ) {
    const drag = dragRef.current;

    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }

    if (
      event.currentTarget.hasPointerCapture(event.pointerId)
    ) {
      event.currentTarget.releasePointerCapture(
        event.pointerId,
      );
    }

    dragRef.current = null;

    if (drag.moved) {
      didDragRef.current = true;
      const position = toSeatingPosition(
        drag.lastWorldX,
        drag.lastWorldY,
      );
      onMoveTable(
        table.id,
        position.positionX,
        position.positionY,
      );
      window.setTimeout(() => {
        didDragRef.current = false;
      }, 0);
    }

    setDragWorldPosition(null);
  }

  function handleCardClick() {
    if (didDragRef.current) {
      didDragRef.current = false;
      return;
    }

    if (selectedGuestId) {
      onAssignGuest(selectedGuestId, table.number);
    }
  }

  function handleDrop(
    event: React.DragEvent<HTMLDivElement>,
  ) {
    event.preventDefault();
    setIsDragOver(false);

    const guestId =
      event.dataTransfer.getData(
        "application/x-seating-guest",
      ) || event.dataTransfer.getData("text/plain");

    if (guestId) {
      onAssignGuest(guestId, table.number);
    }
  }

  return (
    <div
      data-seating-node
      style={{
        left: `${positionX}px`,
        top: `${positionY}px`,
      }}
      className={[
        "absolute z-10 w-[178px] -translate-x-1/2 -translate-y-1/2",
        isDragging ? "z-30" : "z-10",
      ].join(" ")}
    >
      <div
        role="presentation"
        onClick={handleCardClick}
        onDragOver={(event) => {
          event.preventDefault();
          event.dataTransfer.dropEffect = "move";
          setIsDragOver(true);
        }}
        onDragLeave={(event) => {
          if (
            !event.currentTarget.contains(
              event.relatedTarget as Node | null,
            )
          ) {
            setIsDragOver(false);
          }
        }}
        onDrop={handleDrop}
        className={[
          "rounded-[22px] border bg-[#fffdf9] p-3 transition-all duration-200",
          isDragging
            ? "border-[#6e4c12]/35 shadow-[0_24px_50px_rgba(44,41,37,0.2)]"
            : "shadow-[0_14px_34px_rgba(44,41,37,0.1)]",
          isDragOver
            ? "scale-[1.03] border-[#6e4c12] bg-[#d9b982]/14 ring-4 ring-[#d9b982]/25"
            : isOverCapacity
              ? "border-[#8D4B42]/35"
              : "border-[#2c2925]/8",
          selectedGuestId && !isDragging
            ? "cursor-pointer hover:border-[#6e4c12]/35"
            : "",
        ].join(" ")}
      >
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          title="Arraste para mover a mesa"
          className="flex touch-none select-none items-start justify-between gap-2"
        >
          <div className="flex min-w-0 cursor-grab items-center gap-2 active:cursor-grabbing">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#6e4c12] font-serif text-sm text-white">
              {String(table.number).padStart(2, "0")}
            </span>

            <div className="min-w-0">
              <p className="text-[8px] font-semibold uppercase tracking-[0.16em] text-[#2c2925]/35">
                Mesa
              </p>

              <p className="font-serif text-lg leading-none tracking-[-0.03em] text-[#2c2925]">
                {table.number}
              </p>
            </div>
          </div>

          <div
            data-no-drag
            className="flex shrink-0 items-center gap-0.5"
          >
            <button
              type="button"
              data-no-drag
              onPointerDown={(event) =>
                event.stopPropagation()
              }
              onClick={(event) => {
                event.stopPropagation();
                onEditTable(table);
              }}
              title="Editar mesa"
              aria-label={`Editar mesa ${table.number}`}
              className="flex h-6 w-6 items-center justify-center rounded-full text-[#2c2925]/30 transition hover:bg-[#6e4c12]/8 hover:text-[#6e4c12]"
            >
              <PencilSimple size={13} />
            </button>

            <button
              type="button"
              data-no-drag
              onPointerDown={(event) =>
                event.stopPropagation()
              }
              onClick={(event) => {
                event.stopPropagation();
                onDeleteTable(table);
              }}
              title="Excluir mesa"
              aria-label={`Excluir mesa ${table.number}`}
              className="flex h-6 w-6 items-center justify-center rounded-full text-[#2c2925]/30 transition hover:bg-[#8D4B42]/8 hover:text-[#8D4B42]"
            >
              <Trash size={13} />
            </button>
          </div>
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2">
          <span
            className={[
              "flex items-center gap-1 text-[10px] font-semibold",
              isOverCapacity
                ? "text-[#8D4B42]"
                : isFull
                  ? "text-[#6e4c12]"
                  : "text-[#2c2925]/60",
            ].join(" ")}
          >
            <Armchair size={12} weight="duotone" />
            {occupancy}/{maxGuests}
          </span>

          <span
            className={[
              "text-[9px]",
              isOverCapacity
                ? "text-[#8D4B42]/70"
                : "text-[#2c2925]/35",
            ].join(" ")}
          >
            {isOverCapacity
              ? "Lotada"
              : isFull
                ? "Mesa cheia"
                : `${maxGuests - occupancy} vaga${
                    maxGuests - occupancy === 1 ? "" : "s"
                  }`}
          </span>
        </div>

        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#2c2925]/8">
          <div
            style={{ width: `${occupancyPercent}%` }}
            className={[
              "h-full rounded-full transition-all duration-300",
              isOverCapacity
                ? "bg-[#8D4B42]"
                : isFull
                  ? "bg-[#6e4c12]"
                  : "bg-[#d9b982]",
            ].join(" ")}
          />
        </div>

        <div
          data-seating-scroll
          className="seating-guest-scroll mt-2.5 max-h-[104px] touch-pan-y space-y-1 overflow-y-auto overscroll-contain pr-1.5"
        >
          <AnimatePresence initial={false}>
            {guests.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#2c2925]/10 px-2 py-2.5 text-center text-[9px] leading-3.5 text-[#2c2925]/35">
                Arraste um convidado
                <br />
                para sentá-lo aqui
              </div>
            ) : (
              guests.map((guest) => (
                <motion.div
                  key={guest.id}
                  layout
                  initial={{ opacity: 0, y: -4, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.92 }}
                  transition={{
                    duration: 0.2,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <div
                    draggable
                    onDragStart={(event) => {
                      event.stopPropagation();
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
                    onClick={(event) =>
                      event.stopPropagation()
                    }
                    title={`${guest.name} · ${guest.familyName}`}
                    className="group flex cursor-grab items-center gap-1.5 rounded-xl bg-[#6e4c12]/6 px-2 py-1.5 transition hover:bg-[#6e4c12]/10 active:cursor-grabbing"
                  >
                    <Armchair
                      size={11}
                      weight="duotone"
                      className="shrink-0 text-[#6e4c12]"
                    />

                    <span className="min-w-0 flex-1 truncate text-[10px] text-[#2c2925]">
                      {guest.name}
                    </span>

                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        onUnassignGuest(guest.id);
                      }}
                      title="Retirar da mesa"
                      aria-label={`Retirar ${guest.name} da mesa`}
                      className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[#2c2925]/30 transition hover:bg-[#8D4B42]/10 hover:text-[#8D4B42]"
                    >
                      <X size={10} />
                    </button>
                  </div>
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
