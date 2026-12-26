"use client";

import {
  Armchair,
  ArrowsInSimple,
  ArrowsOutSimple,
  Crosshair,
  MagnifyingGlassMinus,
  MagnifyingGlassPlus,
  Plus,
} from "@phosphor-icons/react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import type {
  AdminSeatingGuest,
  AdminSeatingTable,
} from "@/src/services/admin-seating";
import {
  getSeatingWorldBounds,
} from "./seating-coordinates";
import { SeatingTableNode } from "./SeatingTableNode";

interface SeatingCanvasProps {
  tables: AdminSeatingTable[];
  guests: AdminSeatingGuest[];
  maxGuests: number;
  selectedGuestId: string | null;
  isFullscreen?: boolean;
  onToggleFullscreen: () => void;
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

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function SeatingCanvas({
  tables,
  guests,
  maxGuests,
  selectedGuestId,
  isFullscreen = false,
  onToggleFullscreen,
  onAssignGuest,
  onUnassignGuest,
  onMoveTable,
  onEditTable,
  onDeleteTable,
  onCreateTable,
}: SeatingCanvasProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const panRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startPanX: number;
    startPanY: number;
    zoom: number;
  } | null>(null);

  const [viewportSize, setViewportSize] = useState({
    width: 0,
    height: 0,
  });
  const [transform, setTransform] = useState<{
    zoom: number;
    panX: number;
    panY: number;
  } | null>(null);
  const [isPanning, setIsPanning] = useState(false);

  useEffect(() => {
    const viewport = viewportRef.current;

    if (!viewport) return;

    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;

      if (!rect) return;

      setViewportSize({
        width: rect.width,
        height: rect.height,
      });
    });

    observer.observe(viewport);

    return () => observer.disconnect();
  }, []);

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

  const worldBounds = useMemo(
    () => getSeatingWorldBounds(tables),
    [tables],
  );

  const fitTransform = useMemo(() => {
    if (
      viewportSize.width <= 0 ||
      viewportSize.height <= 0
    ) {
      return { zoom: 1, panX: 0, panY: 0 };
    }

    const padding = 16;
    const zoom = Math.max(
      0.02,
      Math.min(
        (viewportSize.width - padding * 2) /
          worldBounds.width,
        (viewportSize.height - padding * 2) /
          worldBounds.height,
      ),
    );

    return {
      zoom,
      panX:
        (viewportSize.width -
          worldBounds.width * zoom) /
          2 -
        worldBounds.originX * zoom,
      panY:
        (viewportSize.height -
          worldBounds.height * zoom) /
          2 -
        worldBounds.originY * zoom,
    };
  }, [viewportSize, worldBounds]);

  const activeTransform = transform ?? fitTransform;
  const minZoom = Math.max(
    0.01,
    fitTransform.zoom * 0.5,
  );
  const maxZoom = Math.max(
    3,
    fitTransform.zoom * 4,
  );

  const zoomPercent = Math.max(
    1,
    Math.round(
      (activeTransform.zoom / fitTransform.zoom) * 100,
    ),
  );

  const hasTables = sortedTables.length > 0;

  function setZoomAt(
    nextZoom: number,
    clientX?: number,
    clientY?: number,
  ) {
    const viewport = viewportRef.current;

    if (!viewport) return;

    const rect = viewport.getBoundingClientRect();
    const focusX =
      clientX !== undefined
        ? clientX - rect.left
        : rect.width / 2;
    const focusY =
      clientY !== undefined
        ? clientY - rect.top
        : rect.height / 2;
    const current = transform ?? fitTransform;
    const clampedZoom = clamp(nextZoom, minZoom, maxZoom);
    const worldX =
      (focusX - current.panX) / current.zoom;
    const worldY =
      (focusY - current.panY) / current.zoom;

    setTransform({
      zoom: clampedZoom,
      panX: focusX - worldX * clampedZoom,
      panY: focusY - worldY * clampedZoom,
    });
  }

  useEffect(() => {
    const viewport = viewportRef.current;

    if (!viewport) return;

    function handleWheel(event: WheelEvent) {
      if (sortedTables.length === 0) return;

      const scrollArea =
        event.target instanceof Element
          ? event.target.closest<HTMLElement>(
              "[data-seating-scroll]",
            )
          : null;

      if (
        scrollArea &&
        scrollArea.scrollHeight > scrollArea.clientHeight
      ) {
        return;
      }

      event.preventDefault();

      const rect = viewport!.getBoundingClientRect();
      const focusX = event.clientX - rect.left;
      const focusY = event.clientY - rect.top;
      const current = transform ?? fitTransform;
      const factor = event.deltaY < 0 ? 1.12 : 1 / 1.12;
      const nextZoom = clamp(
        current.zoom * factor,
        minZoom,
        maxZoom,
      );
      const worldX =
        (focusX - current.panX) / current.zoom;
      const worldY =
        (focusY - current.panY) / current.zoom;

      setTransform({
        zoom: nextZoom,
        panX: focusX - worldX * nextZoom,
        panY: focusY - worldY * nextZoom,
      });
    }

    viewport.addEventListener("wheel", handleWheel, {
      passive: false,
    });

    return () =>
      viewport.removeEventListener("wheel", handleWheel);
  }, [
    sortedTables.length,
    transform,
    fitTransform,
    minZoom,
    maxZoom,
  ]);

  function handleViewportPointerDown(
    event: React.PointerEvent<HTMLDivElement>,
  ) {
    if (event.button !== 0 || !hasTables) return;

    const target = event.target as HTMLElement;

    if (
      target.closest(
        "[data-seating-node], button, a, input, [role='button']",
      )
    ) {
      return;
    }

    const current = transform ?? fitTransform;

    event.currentTarget.setPointerCapture(event.pointerId);
    panRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startPanX: current.panX,
      startPanY: current.panY,
      zoom: current.zoom,
    };
    setIsPanning(true);
  }

  function handleViewportPointerMove(
    event: React.PointerEvent<HTMLDivElement>,
  ) {
    const pan = panRef.current;

    if (!pan || pan.pointerId !== event.pointerId) {
      return;
    }

    const dx = event.clientX - pan.startX;
    const dy = event.clientY - pan.startY;

    setTransform({
      zoom: pan.zoom,
      panX: pan.startPanX + dx,
      panY: pan.startPanY + dy,
    });
  }

  function finishViewportPan(
    event: React.PointerEvent<HTMLDivElement>,
  ) {
    const pan = panRef.current;

    if (!pan || pan.pointerId !== event.pointerId) {
      return;
    }

    if (
      event.currentTarget.hasPointerCapture(event.pointerId)
    ) {
      event.currentTarget.releasePointerCapture(
        event.pointerId,
      );
    }

    panRef.current = null;
    setIsPanning(false);
  }

  return (
    <section
      className={[
        "flex min-h-0 flex-col overflow-hidden bg-white/55",
        isFullscreen
          ? "h-full w-full rounded-none border-0 shadow-none"
          : "h-[560px] rounded-[28px] border border-[#2c2925]/7 xl:h-full",
      ].join(" ")}
    >
      <div className="relative min-h-0 flex-1">
        <div
          ref={viewportRef}
          onPointerDown={handleViewportPointerDown}
          onPointerMove={handleViewportPointerMove}
          onPointerUp={finishViewportPan}
          onPointerCancel={finishViewportPan}
          className={[
            "relative h-full w-full touch-none overflow-hidden bg-[#f5f0e7] select-none",
            hasTables
              ? isPanning
                ? "cursor-grabbing"
                : "cursor-grab"
              : "",
          ].join(" ")}
        >
          <div
            data-seating-canvas
            style={{
              width: worldBounds.width,
              height: worldBounds.height,
              transform: `translate3d(${activeTransform.panX + worldBounds.originX * activeTransform.zoom}px, ${activeTransform.panY + worldBounds.originY * activeTransform.zoom}px, 0) scale(${activeTransform.zoom})`,
              transformOrigin: "0 0",
              backgroundColor: "#f5f0e7",
              backgroundImage:
                "radial-gradient(circle at 1px 1px, rgba(110, 76, 18, 0.13) 1px, transparent 0)",
              backgroundSize: "22px 22px",
            }}
            className="absolute left-0 top-0 origin-top-left"
          >
            {sortedTables.map((table) => (
              <SeatingTableNode
                key={table.id}
                table={table}
                guests={guestsByTable.get(table.number) ?? []}
                maxGuests={maxGuests}
                selectedGuestId={selectedGuestId}
                originX={worldBounds.originX}
                originY={worldBounds.originY}
                zoom={activeTransform.zoom}
                onMoveStart={() =>
                  setTransform(
                    (current) => current ?? fitTransform,
                  )
                }
                onAssignGuest={onAssignGuest}
                onUnassignGuest={onUnassignGuest}
                onMoveTable={onMoveTable}
                onEditTable={onEditTable}
                onDeleteTable={onDeleteTable}
              />
            ))}
          </div>

          {sortedTables.length === 0 && (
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
          )}

          {hasTables && (
            <div className="absolute bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-0.5 rounded-2xl border border-[#2c2925]/8 bg-[#fffdf9]/92 p-1 shadow-[0_12px_32px_rgba(44,41,37,0.14)] backdrop-blur">
              <button
                type="button"
                onClick={() =>
                  setZoomAt(
                    activeTransform.zoom / 1.2,
                  )
                }
                disabled={
                  activeTransform.zoom <= minZoom + 0.0001
                }
                title="Diminuir zoom"
                aria-label="Diminuir zoom"
                className="flex h-8 w-8 items-center justify-center rounded-xl text-[#2c2925]/55 transition hover:bg-[#6e4c12]/8 hover:text-[#6e4c12] disabled:cursor-not-allowed disabled:opacity-30"
              >
                <MagnifyingGlassMinus size={16} />
              </button>

              <span className="min-w-10 text-center text-[10px] font-semibold tabular-nums text-[#2c2925]/55">
                {zoomPercent}%
              </span>

              <button
                type="button"
                onClick={() =>
                  setZoomAt(
                    activeTransform.zoom * 1.2,
                  )
                }
                disabled={
                  activeTransform.zoom >= maxZoom - 0.0001
                }
                title="Aumentar zoom"
                aria-label="Aumentar zoom"
                className="flex h-8 w-8 items-center justify-center rounded-xl text-[#2c2925]/55 transition hover:bg-[#6e4c12]/8 hover:text-[#6e4c12] disabled:cursor-not-allowed disabled:opacity-30"
              >
                <MagnifyingGlassPlus size={16} />
              </button>

              <span className="mx-0.5 h-5 w-px bg-[#2c2925]/8" />

              <button
                type="button"
                onClick={() => setTransform(null)}
                title="Ajustar à tela"
                aria-label="Ajustar mapa à tela"
                className="flex h-8 w-8 items-center justify-center rounded-xl text-[#2c2925]/55 transition hover:bg-[#6e4c12]/8 hover:text-[#6e4c12]"
              >
                <Crosshair size={15} />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onToggleFullscreen}
            title={
              isFullscreen
                ? "Voltar ao tamanho original"
                : "Expandir em tela cheia"
            }
            aria-label={
              isFullscreen
                ? "Sair da tela cheia"
                : "Expandir mapa em tela cheia"
            }
            className={[
              "absolute z-30 flex h-11 w-11 items-center justify-center rounded-2xl border border-[#2c2925]/8 bg-[#fffdf9]/92 text-[#2c2925]/65 shadow-[0_12px_32px_rgba(44,41,37,0.16)] backdrop-blur transition-all duration-200 hover:scale-105 hover:bg-white hover:text-[#6e4c12] active:scale-95",
              isFullscreen
                ? "right-4 top-4"
                : "bottom-4 right-4",
            ].join(" ")}
          >
            {isFullscreen ? (
              <ArrowsInSimple size={20} />
            ) : (
              <ArrowsOutSimple size={20} />
            )}
          </button>

          {isFullscreen && (
            <button
              type="button"
              onClick={onCreateTable}
              title="Adicionar nova mesa"
              aria-label="Adicionar nova mesa"
              className="absolute bottom-4 right-4 z-30 flex h-11 items-center gap-2 rounded-2xl border border-[#2c2925]/8 bg-[#fffdf9] px-4 text-[11px] font-medium text-[#2c2925] shadow-[0_12px_32px_rgba(44,41,37,0.16)] transition-all duration-200 hover:scale-[1.03] hover:bg-white hover:text-[#6e4c12] active:scale-95"
            >
              <Plus size={16} weight="bold" />
              Nova mesa
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
