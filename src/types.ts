export enum Priority {
  LOW = "Baja",
  MEDIUM = "Media",
  HIGH = "Alta",
  CRITICAL = "Crítica"
}

export enum Status {
  PENDING = "Pendiente",
  IN_PROGRESS = "En Proceso",
  ESCALATED = "Escalada",
  RESOLVED = "Resuelta",
  DISMISSED = "No Procede"
}

export interface Complaint {
  id: string; // Unique alphanumeric ID e.g. Q-2026-001
  title: string;
  description: string;
  patientName?: string; // Optional (allows anonymous complaints)
  patientContact?: string;
  
  // Datos de quien interpone la queja (Denunciante)
  complainantName?: string;
  complainantContact?: string;
  complainantRelation?: string; // Relación con el paciente (p. ej. Familiar, Representante, etc.)
  complainantDui?: string; // DUI de quien pone la queja (Formato de El Salvador: 00000000-0)

  receptionDate: string; // ISO date string YYYY-MM-DD
  deadlineDate: string; // ISO date string YYYY-MM-DD
  resolutionDate?: string; // ISO date string YYYY-MM-DD (optional)
  priority: Priority;
  status: Status;
  
  // Responsibility details
  divisionId: string; // "medica" | "programas" | "enfermeria" | "servicios" | "administrativa" | "sis"
  departmentId?: string; // ID of the department (optional)
  unitId?: string; // ID of the specific unit (optional)
  
  // Custom comments or resolution details
  resolutionDetails?: string;
  responseObservations?: string; // Observaciones de la respuesta (response observations)
  escalationCount: number; // number of times it has been escalated
  
  // SIS-specific
  isSisBacklog: boolean; // true if it was registered for SIS categorization later
  sisNotes?: string; // Notes taken during SIS triage
  
  // Documento adjunto inicial de la queja
  attachment?: {
    name: string;
    size: number;
    type: string;
    base64?: string;
  };
  
  // Custom tracking / follow-up log notes
  followUpNotes?: FollowUpNote[];
}

export interface FollowUpNote {
  id: string;
  date: string;
  author: string;
  text: string;
  attachment?: {
    name: string;
    size: number;
    type: string;
    base64?: string;
  };
}

export interface HospitalUnit {
  id: string;
  name: string;
  escalationTarget?: string; // Parent department or division name
}

export interface HospitalDepartment {
  id: string;
  name: string;
  units?: HospitalUnit[];
  escalationTarget?: string; // Parent division name
}

export interface HospitalDivision {
  id: string;
  name: string;
  description?: string;
  departments?: HospitalDepartment[];
  units?: HospitalUnit[]; // Direct units if any
}

export interface AlertLog {
  id: string;
  complaintId: string;
  complaintTitle: string;
  type: "OVERDUE" | "DUE_SOON";
  message: string;
  createdAt: string;
}
