"use client";

import { SidebarSimple } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";

import type {
  AdminSeatingGuest,
  AdminSeatingTable,
} from "@/src/services/admin-seating";
import { SeatingCanvas } from "./SeatingCanvas";
import { SeatingGuestPanel } from "./SeatingGuestPanel";

interface SeatingWorkspaceProps {
  tables: AdminSeatingTable[];
  guests: AdminSeatingGuest[];
  maxGuests: number;
  selectedGuestId: string | null;
  onSelectGuest: (guestId: string) => void;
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

const VIEW_TRANSITION = {
  type: "spring",
  stiffness: 300,
  damping: 32,
  mass: 0.85,
} as const;

const PANEL_TRANSITION = {
  type: "spring",
  stiffness: 360,
  damping: 32,
  mass: 0.85,
} as const;

export function SeatingWorkspace({
  tables,
  guests,
  maxGuests,
  selectedGuestId,
  onSelectGuest,
  onAssignGuest,
  onUnassignGuest,
  onMoveTable,
  onEditTable,
  onDeleteTable,
  onCreateTable,
}: SeatingWorkspaceProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPanelCollapsed, setIsPanelCollapsed] =
    useState(false);

  useEffect(() => {
    if (!isFullscreen) return;

    const originalOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsFullscreen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isFullscreen]);

  const guestPanelProps = {
    guests,
    selectedGuestId,
    onSelectGuest,
    onUnassignGuest,
  };

  const canvasProps = {
    tables,
    guests,
    maxGuests,
    selectedGuestId,
    onAssignGuest,
    onUnassignGuest,
    onMoveTable,
    onEditTable,
    onDeleteTable,
    onCreateTable,
  };

  function openFullscreen() {
    setIsPanelCollapsed(false);
    setIsFullscreen(true);
  }

  return (
    <>
      <div className="grid gap-5 xl:min-h-0 xl:flex-1 xl:grid-cols-[340px_minmax(0,1fr)] 2xl:grid-cols-[360px_minmax(0,1fr)]">
        <div className="h-[440px] min-h-0 xl:h-full">
          <SeatingGuestPanel {...guestPanelProps} />
        </div>

        <div className="min-h-0 min-w-0 xl:h-full">
          <SeatingCanvas
            {...canvasProps}
            isFullscreen={false}
            onToggleFullscreen={openFullscreen}
          />
        </div>
      </div>

      <AnimatePresence>
        {isFullscreen && (
          <motion.div
            key="seating-fullscreen"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 z-[70] overflow-hidden bg-[#f7f4ef]"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={VIEW_TRANSITION}
              style={{ transformOrigin: "100% 100%" }}
              className="absolute inset-0"
            >
              <SeatingCanvas
                {...canvasProps}
                isFullscreen
                onToggleFullscreen={() =>
                  setIsFullscreen(false)
                }
              />
            </motion.div>

            <AnimatePresence initial={false}>
              {isPanelCollapsed ? (
                <motion.button
                  key="seating-panel-collapsed"
                  type="button"
                  onClick={() => setIsPanelCollapsed(false)}
                  title="Mostrar painel de convidados"
                  aria-label="Mostrar painel de convidados"
                  initial={{ opacity: 0, x: -18, scale: 0.86 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: -18, scale: 0.9 }}
                  transition={PANEL_TRANSITION}
                  className="absolute left-4 top-4 z-40 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#2c2925]/8 bg-[#fffdf9] text-[#6e4c12] shadow-[0_18px_45px_rgba(44,41,37,0.18)] transition-colors hover:bg-white active:scale-95"
                >
                  <SidebarSimple size={21} weight="duotone" />
                </motion.button>
              ) : (
                <motion.div
                  key="seating-panel-expanded"
                  initial={{ opacity: 0, x: -32 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -32 }}
                  transition={PANEL_TRANSITION}
                  className="absolute bottom-4 left-4 top-4 z-40 w-[min(300px,calc(100vw-2rem))] sm:w-[340px] 2xl:w-[360px]"
                >
                  <div className="h-full overflow-hidden rounded-[28px] bg-[#fffdf9] shadow-[0_28px_70px_rgba(44,41,37,0.2)]">
                    <SeatingGuestPanel
                      {...guestPanelProps}
                      onCollapse={() =>
                        setIsPanelCollapsed(true)
                      }
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
