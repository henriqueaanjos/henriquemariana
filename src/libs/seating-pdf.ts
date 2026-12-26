import jsPDF from "jspdf";

import type {
  AdminSeatingData,
  AdminSeatingGuest,
} from "@/src/services/admin-seating";
import {
  getSeatingWorldBounds,
  toSeatingWorldPoint,
} from "@/src/components/admin/seating-coordinates";

const COLORS = {
  page: [247, 244, 239] as const,
  card: [255, 252, 247] as const,
  white: [255, 255, 255] as const,
  ink: [44, 41, 37] as const,
  text: [76, 71, 64] as const,
  muted: [148, 143, 134] as const,
  gold: [110, 76, 18] as const,
  goldSoft: [217, 185, 130] as const,
  border: [224, 217, 205] as const,
  track: [235, 229, 218] as const,
  danger: [141, 75, 66] as const,
};

function getFormattedDate() {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date());
}

function getTableGuests(
  data: AdminSeatingData,
  tableNumber: number,
): AdminSeatingGuest[] {
  return data.guests
    .filter((guest) => guest.numMesa === tableNumber)
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}

function drawMapBackground(pdf: jsPDF) {
  const width = pdf.internal.pageSize.getWidth();
  const height = pdf.internal.pageSize.getHeight();

  pdf.setFillColor(...COLORS.page);
  pdf.rect(0, 0, width, height, "F");
}

export function exportSeatingMapPdf(data: AdminSeatingData) {
  const pdf = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  drawMapBackground(pdf);

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 10;
  const seatedCount = data.guests.filter((guest) => {
    return data.tables.some(
      (table) => table.number === guest.numMesa,
    );
  }).length;

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(7.5);
  pdf.setTextColor(...COLORS.gold);
  pdf.text("MAPA DE MESAS", margin, 12.5);

  pdf.setFont("times", "normal");
  pdf.setFontSize(22);
  pdf.setTextColor(...COLORS.ink);
  pdf.text("Mapa de Mesas", margin, 22.5);

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  pdf.setTextColor(...COLORS.muted);
  pdf.text(
    `${data.tables.length} mesa(s) · ${seatedCount} de ${data.guests.length} convidados sentados · capacidade ${data.settings.maxGuestsPerTable} por mesa`,
    margin,
    29.5,
  );

  pdf.setFontSize(7.5);
  pdf.text(getFormattedDate(), pageWidth - margin, 12.5, {
    align: "right",
  });

  const frameLeft = margin;
  const frameTop = 35;
  const frameRight = pageWidth - margin;
  const frameBottom = pageHeight - 12;
  const frameWidth = frameRight - frameLeft;
  const frameHeight = frameBottom - frameTop;

  pdf.setFillColor(...COLORS.card);
  pdf.setDrawColor(...COLORS.border);
  pdf.setLineWidth(0.3);
  pdf.roundedRect(
    frameLeft,
    frameTop,
    frameWidth,
    frameHeight,
    3,
    3,
    "FD",
  );

  if (data.tables.length === 0) {
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(11);
    pdf.setTextColor(...COLORS.muted);
    pdf.text(
      "Nenhuma mesa cadastrada.",
      pageWidth / 2,
      frameTop + frameHeight / 2,
      { align: "center" },
    );
  }

  const innerPadding = 12;
  const usableWidth = frameWidth - innerPadding * 2;
  const usableHeight = frameHeight - innerPadding * 2;
  const boxWidth = 52;
  const lineHeight = 2.9;

  const sortedTables = [...data.tables].sort(
    (a, b) => a.number - b.number,
  );
  const worldBounds = getSeatingWorldBounds(data.tables);

  for (const table of sortedTables) {
    const guests = getTableGuests(data, table.number);

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(6.5);

    const wrappedGuests = guests.map(
      (guest) =>
        pdf.splitTextToSize(
          guest.name,
          boxWidth - 9,
        ) as string[],
    );

    const namesHeight =
      guests.length === 0
        ? 4
        : wrappedGuests.reduce(
            (total, lines) =>
              total + lines.length * lineHeight + 0.8,
            0,
          );

    const boxHeight = 16 + namesHeight;

    const worldPoint = toSeatingWorldPoint(
      table.positionX,
      table.positionY,
    );
    const centerX =
      frameLeft +
      innerPadding +
      ((worldPoint.x - worldBounds.originX) /
        worldBounds.width) *
        usableWidth;
    const centerY =
      frameTop +
      innerPadding +
      ((worldPoint.y - worldBounds.originY) /
        worldBounds.height) *
        usableHeight;

    const boxX = Math.max(
      frameLeft + 2,
      Math.min(
        frameRight - boxWidth - 2,
        centerX - boxWidth / 2,
      ),
    );
    const boxY = Math.max(
      frameTop + 2,
      Math.min(
        frameBottom - boxHeight - 2,
        centerY - boxHeight / 2,
      ),
    );

    pdf.setFillColor(...COLORS.white);
    pdf.setDrawColor(...COLORS.goldSoft);
    pdf.setLineWidth(0.35);
    pdf.roundedRect(
      boxX,
      boxY,
      boxWidth,
      boxHeight,
      2.5,
      2.5,
      "FD",
    );

    pdf.setFillColor(...COLORS.gold);
    pdf.circle(boxX + 7.5, boxY + 7.5, 4.2, "F");

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    pdf.setTextColor(...COLORS.white);
    pdf.text(
      String(table.number),
      boxX + 7.5,
      boxY + 8.6,
      { align: "center" },
    );

    pdf.setFontSize(8.5);
    pdf.setTextColor(...COLORS.ink);
    pdf.text(`Mesa ${table.number}`, boxX + 13.5, boxY + 6.6);

    const maxGuests = data.settings.maxGuestsPerTable;
    const isOverCapacity = guests.length > maxGuests;

    pdf.setFontSize(7.5);
    const occupancyColor = isOverCapacity
      ? COLORS.danger
      : COLORS.gold;
    pdf.setTextColor(
      occupancyColor[0],
      occupancyColor[1],
      occupancyColor[2],
    );
    pdf.text(
      `${guests.length}/${maxGuests}`,
      boxX + boxWidth - 4,
      boxY + 6.6,
      { align: "right" },
    );

    const barX = boxX + 13.5;
    const barY = boxY + 8.8;
    const barWidth = boxWidth - 17.5;
    const barHeight = 1.4;

    pdf.setFillColor(...COLORS.track);
    pdf.roundedRect(
      barX,
      barY,
      barWidth,
      barHeight,
      0.7,
      0.7,
      "F",
    );

    if (guests.length > 0 && maxGuests > 0) {
      const ratio = Math.min(1, guests.length / maxGuests);

      pdf.setFillColor(
        occupancyColor[0],
        occupancyColor[1],
        occupancyColor[2],
      );
      pdf.roundedRect(
        barX,
        barY,
        Math.max(0.8, barWidth * ratio),
        barHeight,
        0.7,
        0.7,
        "F",
      );
    }

    let textY = boxY + 15.5;

    if (guests.length === 0) {
      pdf.setFont("helvetica", "italic");
      pdf.setFontSize(6.5);
      pdf.setTextColor(...COLORS.muted);
      pdf.text("Sem convidados", boxX + 4.5, textY);
      continue;
    }

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(6.5);
    pdf.setTextColor(...COLORS.text);

    for (const lines of wrappedGuests) {
      for (const line of lines) {
        pdf.text(line, boxX + 4.5, textY);
        textY += lineHeight;
      }

      textY += 0.8;
    }
  }

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(7);
  pdf.setTextColor(...COLORS.muted);
  pdf.text(
    "Mapa de Mesas · Mariana & Henrique",
    margin,
    pageHeight - 5,
  );
  pdf.text("1", pageWidth - margin, pageHeight - 5, {
    align: "right",
  });

  pdf.save("mapa-de-mesas.pdf");
}

type TablePdfRow = {
  table: string;
  name: string;
};

export function exportSeatingTablePdf(data: AdminSeatingData) {
  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  drawMapBackground(pdf);

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  const tableColumnX = margin + 4;
  const nameColumnX = margin + 42;

  const sortedTables = [...data.tables].sort(
    (a, b) => a.number - b.number,
  );
  const validTableNumbers = new Set(
    data.tables.map((table) => table.number),
  );

  const rows: TablePdfRow[] = [];
  let seatedCount = 0;

  for (const table of sortedTables) {
    const guests = getTableGuests(data, table.number);
    seatedCount += guests.length;

    if (guests.length === 0) {
      rows.push({
        table: `Mesa ${table.number}`,
        name: "Nenhum convidado sentado",
      });
      continue;
    }

    for (const guest of guests) {
      rows.push({
        table: `Mesa ${table.number}`,
        name: guest.name,
      });
    }
  }

  const unassignedGuests = data.guests
    .filter(
      (guest) =>
        guest.numMesa === null ||
        !validTableNumbers.has(guest.numMesa),
    )
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

  for (const guest of unassignedGuests) {
    rows.push({
      table: "Sem mesa",
      name: guest.name,
    });
  }

  let y = 0;
  let pageNumber = 1;

  function drawDocumentHeader() {
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(7.5);
    pdf.setTextColor(...COLORS.gold);
    pdf.text("MAPA DE MESAS", margin, 13);

    pdf.setFont("times", "normal");
    pdf.setFontSize(22);
    pdf.setTextColor(...COLORS.ink);
    pdf.text("Lista de Convidados por Mesa", margin, 23);

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.setTextColor(...COLORS.muted);
    pdf.text(
      `${sortedTables.length} mesa(s) · ${seatedCount} convidado(s) sentado(s) · ${unassignedGuests.length} sem mesa · capacidade ${data.settings.maxGuestsPerTable} por mesa`,
      margin,
      30,
    );

    pdf.setFontSize(7.5);
    pdf.text(getFormattedDate(), pageWidth - margin, 13, {
      align: "right",
    });
  }

  function drawTableHeader() {
    pdf.setFillColor(...COLORS.gold);
    pdf.roundedRect(margin, y, contentWidth, 8, 1.2, 1.2, "F");

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    pdf.setTextColor(...COLORS.white);
    pdf.text("Mesa", tableColumnX, y + 5.2);
    pdf.text("Nome do Convidado", nameColumnX, y + 5.2);

    y += 8;
  }

  drawDocumentHeader();
  y = 38;
  drawTableHeader();

  if (rows.length === 0) {
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    pdf.setTextColor(...COLORS.muted);
    pdf.text(
      "Nenhum convidado cadastrado.",
      pageWidth / 2,
      y + 20,
      { align: "center" },
    );
  }

  rows.forEach((row, index) => {
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);

    const nameLines = pdf.splitTextToSize(
      row.name,
      contentWidth - 46,
    ) as string[];
    const lineHeight = 4.2;
    const rowHeight = Math.max(
      9,
      nameLines.length * lineHeight + 3.5,
    );

    if (y + rowHeight > pageHeight - 18) {
      pdf.addPage();
      pageNumber += 1;
      drawMapBackground(pdf);
      y = 14;

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(8);
      pdf.setTextColor(...COLORS.gold);
      pdf.text(
        `Mapa de Mesas · continuação (${pageNumber})`,
        margin,
        y + 4,
      );
      y += 8;
      drawTableHeader();
    }

    if (index % 2 === 0) {
      pdf.setFillColor(...COLORS.white);
      pdf.rect(margin, y, contentWidth, rowHeight, "F");
    } else {
      pdf.setFillColor(...COLORS.card);
      pdf.rect(margin, y, contentWidth, rowHeight, "F");
    }

    pdf.setDrawColor(...COLORS.border);
    pdf.setLineWidth(0.15);
    pdf.line(
      margin,
      y + rowHeight,
      margin + contentWidth,
      y + rowHeight,
    );

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8.5);
    const tableTextColor =
      row.table === "Sem mesa"
        ? COLORS.muted
        : COLORS.gold;
    pdf.setTextColor(
      tableTextColor[0],
      tableTextColor[1],
      tableTextColor[2],
    );
    pdf.text(row.table, tableColumnX, y + 5.6);

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    const nameTextColor =
      row.name === "Nenhum convidado sentado"
        ? COLORS.muted
        : COLORS.ink;
    pdf.setTextColor(
      nameTextColor[0],
      nameTextColor[1],
      nameTextColor[2],
    );

    let nameY = y + 5.4;
    for (const line of nameLines) {
      pdf.text(line, nameColumnX, nameY);
      nameY += lineHeight;
    }

    y += rowHeight;
  });

  const totalPages = pdf.getNumberOfPages();

  for (let page = 1; page <= totalPages; page += 1) {
    pdf.setPage(page);

    pdf.setDrawColor(...COLORS.border);
    pdf.setLineWidth(0.2);
    pdf.line(
      margin,
      pageHeight - 11,
      pageWidth - margin,
      pageHeight - 11,
    );

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7);
    pdf.setTextColor(...COLORS.muted);
    pdf.text(
      "Mapa de Mesas · Mariana & Henrique",
      margin,
      pageHeight - 6,
    );
    pdf.text(
      `${page}/${totalPages}`,
      pageWidth - margin,
      pageHeight - 6,
      { align: "right" },
    );
  }

  pdf.save("lista-de-convidados-por-mesa.pdf");
}
