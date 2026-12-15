export type DrawingDiscipline =
  | "ARCHITECTURAL"
  | "STRUCTURAL"
  | "MECHANICAL"
  | "ELECTRICAL"
  | "PLUMBING";

export const DISCIPLINES: {
  value: DrawingDiscipline;
  label: string;
  prefix: string;
  badgeClass: string;
}[] = [
  {
    value: "ARCHITECTURAL",
    label: "معماري",
    prefix: "A",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  {
    value: "STRUCTURAL",
    label: "إنشائي",
    prefix: "S",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
  },
  {
    value: "MECHANICAL",
    label: "ميكانيكا / تكييف",
    prefix: "M",
    badgeClass: "bg-teal-50 text-teal-700 border-teal-200",
  },
  {
    value: "ELECTRICAL",
    label: "كهرباء",
    prefix: "E",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  {
    value: "PLUMBING",
    label: "سباكة وصحي",
    prefix: "P",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
  },
];

export function getDisciplineMeta(discipline: string) {
  return (
    DISCIPLINES.find((d) => d.value === discipline) ?? {
      value: "ARCHITECTURAL" as DrawingDiscipline,
      label: discipline,
      prefix: "G",
      badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
    }
  );
}

export function getLinkedTypeLabel(linkedType?: string | null): string {
  switch (linkedType) {
    case "RFI":
      return "طلب استفسار (RFI)";
    case "PHOTO":
      return "صورة موقع (Photo)";
    case "PUNCH_ITEM":
      return "ملاحظة عيب (Punch Item)";
    default:
      return "ملاحظة عامة";
  }
}

export function getLinkedTypeBadge(linkedType?: string | null): string {
  switch (linkedType) {
    case "RFI":
      return "bg-rose-100 text-rose-800 border-rose-200";
    case "PHOTO":
      return "bg-sky-100 text-sky-800 border-sky-200";
    case "PUNCH_ITEM":
      return "bg-amber-100 text-amber-800 border-amber-200";
    default:
      return "bg-slate-100 text-slate-700 border-slate-200";
  }
}

export interface ExtractedTitleBlock {
  fileName: string;
  fileSize: number;
  number: string;
  title: string;
  discipline: DrawingDiscipline;
  revisionNo: string;
  confidence: "high" | "medium";
}

/**
 * Simulated Title Block extractor that parses drawing code, discipline,
 * revision number, and human-readable title from PDF file names.
 * In production, a background PDF text/OCR worker complements this by
 * reading the bottom-right title block box directly.
 */
export function parseTitleBlockFromFilename(
  fileName: string,
  fileSize = 0
): ExtractedTitleBlock {
  const cleanBase = fileName.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ").trim();

  // Match sheet code like A-101, S 204, M-301, E-102, P-05
  const codeMatch = cleanBase.match(/\b([ASMEPG])\s*-?\s*(\d{2,4}[A-Z]?)\b/i);
  let number = "A-000";
  let discipline: DrawingDiscipline = "ARCHITECTURAL";
  let confidence: "high" | "medium" = "medium";

  if (codeMatch) {
    const prefix = codeMatch[1].toUpperCase();
    const digits = codeMatch[2].toUpperCase();
    number = `${prefix}-${digits}`;
    confidence = "high";
    if (prefix === "S") discipline = "STRUCTURAL";
    else if (prefix === "M") discipline = "MECHANICAL";
    else if (prefix === "E") discipline = "ELECTRICAL";
    else if (prefix === "P") discipline = "PLUMBING";
    else discipline = "ARCHITECTURAL";
  } else if (/إنشائي|struct|column|slab|foundation/i.test(cleanBase)) {
    discipline = "STRUCTURAL";
    number = `S-${Math.floor(100 + Math.random() * 800)}`;
  } else if (/تكييف|ميكانيكا|hvac|mech|chiller/i.test(cleanBase)) {
    discipline = "MECHANICAL";
    number = `M-${Math.floor(100 + Math.random() * 800)}`;
  } else if (/كهرباء|elec|panel|light/i.test(cleanBase)) {
    discipline = "ELECTRICAL";
    number = `E-${Math.floor(100 + Math.random() * 800)}`;
  } else if (/سباكة|صحي|plumb|pipe/i.test(cleanBase)) {
    discipline = "PLUMBING";
    number = `P-${Math.floor(100 + Math.random() * 800)}`;
  }

  // Match revision like Rev 2, Rev2, R1, v03
  const revMatch = cleanBase.match(/\b(?:rev|r|v)\s*\.?\s*(\d{1,2})\b/i);
  const revisionNo = revMatch ? `Rev ${parseInt(revMatch[1], 10)}` : "Rev 0";

  // Build readable title by stripping code & rev tokens
  let title = cleanBase
    .replace(/\b[ASMEPG]\s*-?\s*\d{2,4}[A-Z]?\b/gi, "")
    .replace(/\b(?:rev|r|v)\s*\.?\s*\d{1,2}\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!title) {
    title = `مخطط ${getDisciplineMeta(discipline).label} — ${number}`;
  }

  return {
    fileName,
    fileSize,
    number,
    title,
    discipline,
    revisionNo,
    confidence,
  };
}
