import { Complaint, Status } from "../types";

export const TODAY = (() => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
})();

export function getRelativeDate(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDaysDifference(date1Str: string, date2Str: string): number {
  const d1 = new Date(date1Str);
  const d2 = new Date(date2Str);
  const diffTime = d2.getTime() - d1.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

export function getComplaintAlertState(complaint: Complaint): "OVERDUE" | "DUE_SOON" | "NORMAL" {
  if (complaint.status === Status.RESOLVED || complaint.status === Status.DISMISSED) {
    return "NORMAL";
  }

  const daysRemaining = getDaysDifference(TODAY, complaint.deadlineDate);

  if (daysRemaining < 0) {
    return "OVERDUE";
  } else if (daysRemaining <= 1) {
    return "DUE_SOON";
  }

  return "NORMAL";
}

export function formatFriendlyDate(dateStr: string): string {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  const year = parts[0];
  const monthNames = [
    "enero", "febrero", "marzo", "abril", "mayo", "junio",
    "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"
  ];
  const month = monthNames[parseInt(parts[1], 10) - 1];
  const day = parseInt(parts[2], 10);
  return `${day} de ${month}, ${year}`;
}
