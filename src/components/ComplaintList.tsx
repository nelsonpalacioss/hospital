import React, { useState } from "react";
import { Complaint, Status, Priority, FollowUpNote } from "../types";
import { ORGANIGRAMA, getAreaFullName, getEscalationPath } from "../data/organigrama";
import { TODAY, getComplaintAlertState, formatFriendlyDate, getDaysDifference } from "../utils/dateUtils";
import ConfirmationModal from "./ConfirmationModal";
import { 
  Search, 
  Filter, 
  Calendar, 
  Clock, 
  User, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  Maximize2,
  ChevronRight,
  Sparkles,
  ArrowUpRight,
  SlidersHorizontal,
  FileCheck,
  Archive,
  History,
  X,
  Pencil,
  Trash2,
  Paperclip,
  Download,
  FileText,
  Eye,
  Save
} from "lucide-react";

interface ComplaintListProps {
  complaints: Complaint[];
  selectedComplaintId?: string | null;
  onSelectComplaint: (id: string | null) => void;
  onUpdateComplaint: (updated: Complaint) => void;
  onDeleteComplaint?: (id: string) => void;
  onEditComplaint?: (complaint: Complaint) => void;
  readOnly?: boolean;
}

export default function ComplaintList({ 
  complaints, 
  selectedComplaintId, 
  onSelectComplaint, 
  onUpdateComplaint,
  onDeleteComplaint,
  onEditComplaint,
  readOnly = false
}: ComplaintListProps) {
  // Search and Filter States
  const [searchTerm, setSearchTerm] = useState("");
  const [filterDivision, setFilterDivision] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterPriority, setFilterPriority] = useState("");
  const [filterAlertState, setFilterAlertState] = useState(""); // "OVERDUE", "DUE_SOON", "NORMAL"
  const [viewMode, setViewMode] = useState<"ALL" | "SIS_ONLY">("ALL");

  // Local state for actions in Detail Modal
  const [resolutionDetails, setResolutionDetails] = useState("");
  const [classificationDivision, setClassificationDivision] = useState("");
  const [classificationDept, setClassificationDept] = useState("");
  const [classificationUnit, setClassificationUnit] = useState("");

  // States for new follow-up notes
  const [newNoteText, setNewNoteText] = useState("");
  const [newNoteAuthor, setNewNoteAuthor] = useState("");
  const [markAsResolved, setMarkAsResolved] = useState(false);
  const [attachedFile, setAttachedFile] = useState<{
    name: string;
    size: number;
    type: string;
    base64?: string;
  } | null>(null);
  const [previewAttachment, setPreviewAttachment] = useState<{
    name: string;
    size: number;
    type: string;
    base64?: string;
  } | null>(null);

  const handleAttachedFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        setAttachedFile({
          name: file.name,
          size: file.size,
          type: file.type,
          base64: result
        });
      };
      reader.readAsDataURL(file);
    }
  };

  // Dismiss ("No Procede") and Custom Alert/Confirm States
  const [showDismissForm, setShowDismissForm] = useState(false);
  const [dismissReason, setDismissReason] = useState("");
  const [isEditingResolution, setIsEditingResolution] = useState(false);
  const [editingResolutionText, setEditingResolutionText] = useState("");
  const [responseObservations, setResponseObservations] = useState("");

  const [modalConfig, setModalConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    type: "danger" | "info" | "success" | "warning";
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: "",
    message: "",
    type: "info",
    onConfirm: () => {},
  });

  const closeModal = () => {
    setModalConfig((prev) => ({ ...prev, isOpen: false }));
  };

  const showNotification = (title: string, message: string, type: "danger" | "info" | "success" | "warning" = "info") => {
    setModalConfig({
      isOpen: true,
      title,
      message,
      confirmText: "Entendido",
      cancelText: "",
      type,
      onConfirm: () => closeModal(),
    });
  };

  const selectedComplaint = complaints.find(c => c.id === selectedComplaintId);

  // Extract all attachments from selectedComplaint (both initial and followUpNotes) for central display
  const allAttachments = [
    ...(selectedComplaint?.attachment ? [{
      name: selectedComplaint.attachment.name,
      size: selectedComplaint.attachment.size,
      type: selectedComplaint.attachment.type,
      base64: selectedComplaint.attachment.base64,
      noteAuthor: "Ingreso Inicial",
      noteDate: selectedComplaint.receptionDate,
      noteText: "Documento de respaldo adjunto al registrar la queja."
    }] : []),
    ...(selectedComplaint?.followUpNotes
      ?.filter(n => n.attachment)
      ?.map(n => ({
        name: n.attachment!.name,
        size: n.attachment!.size,
        type: n.attachment!.type,
        base64: n.attachment!.base64,
        noteAuthor: n.author,
        noteDate: n.date,
        noteText: n.text
      })) || [])
  ];

  // Filter complaints list
  const filteredComplaints = complaints.filter(c => {
    // Search match
    const matchSearch = 
      c.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.patientName && c.patientName.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (c.complainantName && c.complainantName.toLowerCase().includes(searchTerm.toLowerCase()));

    // Division match
    const matchDivision = filterDivision ? c.divisionId === filterDivision : true;

    // Status match
    const matchStatus = filterStatus ? c.status === filterStatus : true;

    // Priority match
    const matchPriority = filterPriority ? c.priority === filterPriority : true;

    // Alert State match
    let matchAlert = true;
    if (filterAlertState) {
      const state = getComplaintAlertState(c);
      matchAlert = state === filterAlertState;
    }

    // Tab filtering (All vs SIS backlog only)
    const matchViewMode = viewMode === "SIS_ONLY" ? c.isSisBacklog : true;

    return matchSearch && matchDivision && matchStatus && matchPriority && matchAlert && matchViewMode;
  });

  // Calculate remaining or taken response days
  const getResponseTimeText = (c: Complaint) => {
    if (c.status === Status.RESOLVED) {
      if (c.resolutionDate) {
        const days = getDaysDifference(c.receptionDate, c.resolutionDate);
        return {
          text: `Resuelta en ${days} día(s)`,
          color: "text-emerald-600 font-bold"
        };
      }
      return { text: "Resuelta", color: "text-emerald-600 font-bold" };
    }

    const daysRemaining = getDaysDifference(TODAY, c.deadlineDate);
    if (daysRemaining < 0) {
      return {
        text: `Vencida por ${Math.abs(daysRemaining)} día(s)`,
        color: "text-red-600 font-extrabold font-mono"
      };
    } else if (daysRemaining === 0) {
      return {
        text: "Vence hoy",
        color: "text-amber-600 font-bold font-mono"
      };
    } else if (daysRemaining === 1) {
      return {
        text: "Vence mañana",
        color: "text-amber-600 font-medium font-mono"
      };
    } else {
      return {
        text: `${daysRemaining} día(s) restante(s)`,
        color: "text-gray-600"
      };
    }
  };

  // Actions handlers
  const handleAddFollowUpNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComplaint) return;
    
    // VERIFICACIÓN DE NOMBRE: Asegurar que el nombre de quien documenta no esté vacío
    if (!newNoteAuthor.trim()) {
      showNotification(
        "Nombre Requerido", 
        `Por favor, verifique e ingrese su Nombre/Cargo para documentar este seguimiento al expediente de ${selectedComplaint.patientName || "Anónimo"}.`, 
        "warning"
      );
      return;
    }

    if (!newNoteText.trim()) {
      showNotification("Nota Vacía", "Por favor escriba un texto para la nota de seguimiento o respuesta.", "warning");
      return;
    }

    const newNote: FollowUpNote = {
      id: `NOTE-${Date.now()}`,
      date: TODAY,
      author: newNoteAuthor.trim(),
      text: newNoteText.trim(),
      attachment: attachedFile || undefined
    };

    const updatedNotes = selectedComplaint.followUpNotes 
      ? [...selectedComplaint.followUpNotes, newNote]
      : [newNote];

    let newStatus = selectedComplaint.status;
    let resDate = selectedComplaint.resolutionDate;
    let resDetails = selectedComplaint.resolutionDetails;

    if (markAsResolved) {
      newStatus = Status.RESOLVED;
      resDate = TODAY;
      resDetails = `[Resuelto vía Bitácora por ${newNote.author}]: ${newNoteText.trim()}`;
    } else {
      // If currently pending, move to IN_PROGRESS when a note is added
      if (newStatus === Status.PENDING) {
        newStatus = Status.IN_PROGRESS;
      }
    }

    const updated: Complaint = {
      ...selectedComplaint,
      status: newStatus,
      resolutionDate: resDate,
      resolutionDetails: resDetails,
      followUpNotes: updatedNotes
    };

    onUpdateComplaint(updated);
    setNewNoteText("");
    setAttachedFile(null);
    setMarkAsResolved(false);

    if (markAsResolved) {
      showNotification(
        "Queja Resuelta", 
        `La queja del paciente ${selectedComplaint.patientName || "Anónimo"} ha sido resuelta y consignada con éxito.`, 
        "success"
      );
    } else {
      showNotification(
        "Seguimiento Guardado", 
        "La nota de seguimiento ha sido documentada y agregada al historial exitosamente.", 
        "success"
      );
    }
  };

  React.useEffect(() => {
    setIsEditingResolution(false);
    setEditingResolutionText("");
    setNewNoteText("");
    setAttachedFile(null);
    setMarkAsResolved(false);
    setResponseObservations(selectedComplaint?.responseObservations || "");
  }, [selectedComplaintId, selectedComplaint?.responseObservations]);

  const handleSaveResponseObservations = () => {
    if (!selectedComplaint) return;
    const updated: Complaint = {
      ...selectedComplaint,
      responseObservations: responseObservations.trim()
    };
    onUpdateComplaint(updated);
    showNotification("Observaciones Guardadas", "Las observaciones sobre la respuesta han sido grabadas en el expediente correctamente.", "success");
  };

  const handleStartEditResolution = () => {
    if (!selectedComplaint) return;
    setEditingResolutionText(selectedComplaint.resolutionDetails || "");
    setIsEditingResolution(true);
  };

  const handleSaveResolution = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComplaint) return;
    if (!editingResolutionText.trim()) {
      showNotification("Detalles Requeridos", "Por favor escriba la resolución.", "warning");
      return;
    }

    const updated: Complaint = {
      ...selectedComplaint,
      resolutionDetails: editingResolutionText.trim()
    };

    onUpdateComplaint(updated);
    setIsEditingResolution(false);
    showNotification("Resolución Modificada", "La resolución / cierre del expediente ha sido actualizada correctamente.", "success");
  };

  const handleReopenComplaint = () => {
    if (!selectedComplaint) return;

    setModalConfig({
      isOpen: true,
      title: "Reabrir Expediente",
      message: "¿Está seguro que desea reabrir este expediente? El estado cambiará a 'En Proceso' y se eliminarán los datos de cierre anteriores.",
      confirmText: "Sí, Reabrir",
      cancelText: "Cancelar",
      type: "warning",
      onConfirm: () => {
        const updated: Complaint = {
          ...selectedComplaint,
          status: Status.IN_PROGRESS,
          resolutionDate: undefined,
          resolutionDetails: undefined
        };
        onUpdateComplaint(updated);
        setIsEditingResolution(false);
        setEditingResolutionText("");
        closeModal();
        showNotification("Expediente Reabierto", "El expediente ha sido reabierto y se encuentra en estado 'En Proceso' para su seguimiento.", "info");
      }
    });
  };

  const handleResolve = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComplaint) return;
    if (!resolutionDetails.trim()) {
      showNotification("Detalles Requeridos", "Por favor detalle las acciones tomadas para resolver la queja.", "warning");
      return;
    }

    const updated: Complaint = {
      ...selectedComplaint,
      status: Status.RESOLVED,
      resolutionDate: TODAY,
      resolutionDetails: resolutionDetails.trim()
    };

    onUpdateComplaint(updated);
    setResolutionDetails("");
  };

  const handleDismiss = () => {
    if (!selectedComplaint) return;
    if (!dismissReason.trim()) {
      showNotification("Justificación Requerida", "Debe escribir una justificación para poder desechar la queja.", "warning");
      return;
    }

    const updated: Complaint = {
      ...selectedComplaint,
      status: Status.DISMISSED,
      resolutionDate: TODAY,
      resolutionDetails: `[No Procede] Justificación: ${dismissReason.trim()}`
    };

    onUpdateComplaint(updated);
    setDismissReason("");
    setShowDismissForm(false);
  };

  const handleEscalate = () => {
    if (!selectedComplaint) return;
    
    // Higher authority escalation calculation
    const currentCount = selectedComplaint.escalationCount;
    const paths = getEscalationPath(
      selectedComplaint.divisionId,
      selectedComplaint.departmentId,
      selectedComplaint.unitId
    );

    const maxEscalation = paths.length - 1;
    if (currentCount >= maxEscalation) {
      showNotification(
        "Nivel Máximo",
        `Esta queja ya se encuentra escalada al nivel máximo de jerarquía: ${paths[maxEscalation]}`,
        "info"
      );
      return;
    }

    setModalConfig({
      isOpen: true,
      title: "Confirmar Escalamiento",
      message: `¿Desea escalar esta queja al siguiente nivel de la jerarquía administrativa del Hospital?\n\nSiguiente nivel: ${paths[currentCount + 1]}`,
      confirmText: "Escalar Queja",
      cancelText: "Cancelar",
      type: "warning",
      onConfirm: () => {
        const updated: Complaint = {
          ...selectedComplaint,
          status: Status.ESCALATED,
          escalationCount: currentCount + 1
        };
        onUpdateComplaint(updated);
        closeModal();
      }
    });
  };

  // Classify / Categorize SIS complaint
  const handleClassifySis = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComplaint) return;
    if (!classificationDivision) {
      showNotification("Selección Requerida", "Por favor seleccione una división válida para asignar el área responsable.", "warning");
      return;
    }

    const updated: Complaint = {
      ...selectedComplaint,
      divisionId: classificationDivision,
      departmentId: classificationDept || undefined,
      unitId: classificationUnit || undefined,
      isSisBacklog: false,
      status: Status.IN_PROGRESS, // move from Pending to In Progress since it is now assigned
      sisNotes: selectedComplaint.sisNotes ? `${selectedComplaint.sisNotes} (Clasificado el ${TODAY})` : undefined
    };

    onUpdateComplaint(updated);
    // Reset selectors
    setClassificationDivision("");
    setClassificationDept("");
    setClassificationUnit("");
  };

  const selectedDivisionObj = ORGANIGRAMA.find(div => div.id === classificationDivision);
  const classDeptOptions = selectedDivisionObj?.departments || [];
  let classUnitOptions: { id: string; name: string }[] = [];
  if (selectedDivisionObj) {
    if (classificationDept) {
      const dept = selectedDivisionObj.departments?.find(d => d.id === classificationDept);
      classUnitOptions = dept?.units || [];
    } else {
      classUnitOptions = selectedDivisionObj.units || [];
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      
      {/* Search & Filter Toolbar + List Table */}
      <div className="lg:col-span-7 xl:col-span-8 bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
        
        {/* Toggle between All Complaints and SIS Queue */}
        <div className="flex border-b border-slate-200">
          <button
            onClick={() => { setViewMode("ALL"); onSelectComplaint(null); }}
            className={`px-4 py-2 text-sm font-bold border-b-2 transition duration-150 flex items-center space-x-2 ${
              viewMode === "ALL" 
                ? "border-blue-700 text-blue-700" 
                : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            <History size={16} />
            <span>Todas las Quejas</span>
            <span className="bg-slate-100 text-slate-700 text-xs px-2 py-0.5 rounded-full font-mono">
              {complaints.length}
            </span>
          </button>
          <button
            onClick={() => { setViewMode("SIS_ONLY"); onSelectComplaint(null); }}
            className={`px-4 py-2 text-sm font-bold border-b-2 transition duration-150 flex items-center space-x-2 ${
              viewMode === "SIS_ONLY" 
                ? "border-indigo-600 text-indigo-700" 
                : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            <Archive size={16} />
            <span>Buzón Express SIS (Sin clasificar)</span>
            <span className="bg-indigo-100 text-indigo-800 text-xs px-2 py-0.5 rounded-full font-mono font-bold">
              {complaints.filter(c => c.isSisBacklog).length}
            </span>
          </button>
        </div>

        {/* Filters Panel */}
        <div className="space-y-3 p-4 bg-slate-50 border border-slate-200/60 rounded-xl">
          <div className="flex flex-col md:flex-row gap-3">
            {/* Search Input */}
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-2.5 text-slate-400" size={18} />
              <input 
                type="text"
                placeholder="Buscar por código, paciente, título o hechos..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-xs bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              />
            </div>

            {/* Division Filter */}
            {viewMode !== "SIS_ONLY" && (
              <div className="min-w-[160px]">
                <select
                  value={filterDivision}
                  onChange={(e) => setFilterDivision(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                >
                  <option value="">División: Todas</option>
                  {ORGANIGRAMA.map(div => (
                    <option key={div.id} value={div.id}>{div.name}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-3 pt-2 border-t border-slate-200 text-xs">
            {/* Status Filter */}
            <div className="flex items-center space-x-1.5">
              <span className="text-slate-500 font-semibold">Estado:</span>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-2 py-1 border border-slate-300 rounded-md bg-white text-xs"
              >
                <option value="">Todos</option>
                <option value={Status.PENDING}>{Status.PENDING}</option>
                <option value={Status.IN_PROGRESS}>{Status.IN_PROGRESS}</option>
                <option value={Status.ESCALATED}>{Status.ESCALATED}</option>
                <option value={Status.RESOLVED}>{Status.RESOLVED}</option>
                <option value={Status.DISMISSED}>{Status.DISMISSED}</option>
              </select>
            </div>

            {/* Priority Filter */}
            <div className="flex items-center space-x-1.5">
              <span className="text-slate-500 font-semibold">Prioridad:</span>
              <select
                value={filterPriority}
                onChange={(e) => setFilterPriority(e.target.value)}
                className="px-2 py-1 border border-slate-300 rounded-md bg-white text-xs"
              >
                <option value="">Todas</option>
                <option value={Priority.LOW}>{Priority.LOW}</option>
                <option value={Priority.MEDIUM}>{Priority.MEDIUM}</option>
                <option value={Priority.HIGH}>{Priority.HIGH}</option>
                <option value={Priority.CRITICAL}>{Priority.CRITICAL}</option>
              </select>
            </div>

            {/* Alert State Filter */}
            <div className="flex items-center space-x-1.5">
              <span className="text-slate-500 font-semibold">Plazos:</span>
              <select
                value={filterAlertState}
                onChange={(e) => setFilterAlertState(e.target.value)}
                className="px-2 py-1 border border-slate-300 rounded-md bg-white text-xs text-rose-700 font-bold"
              >
                <option value="">Todos los plazos</option>
                <option value="OVERDUE">🚨 Plazo Expirado (Vencidas)</option>
                <option value="DUE_SOON">⚠️ Por Vencer (Próximas 24h)</option>
                <option value="NORMAL">✅ Dentro de Plazo</option>
              </select>
            </div>

            {/* Reset Button */}
            {(searchTerm || filterDivision || filterStatus || filterPriority || filterAlertState) && (
              <button
                onClick={() => {
                  setSearchTerm("");
                  setFilterDivision("");
                  setFilterStatus("");
                  setFilterPriority("");
                  setFilterAlertState("");
                }}
                className="text-xs text-rose-600 hover:text-rose-700 font-bold flex items-center space-x-1 ml-auto"
              >
                <X size={12} />
                <span>Limpiar filtros</span>
              </button>
            )}
          </div>
        </div>

        {/* Complaints Table / Cards List */}
        <div className="overflow-x-auto border border-slate-200 rounded-xl shadow-xs">
          {filteredComplaints.length === 0 ? (
            <div className="p-8 text-center text-slate-500 space-y-2">
              <Search className="mx-auto text-slate-300" size={32} />
              <p className="text-sm font-semibold">No se encontraron quejas hospitalarias</p>
              <p className="text-xs">Pruebe ajustando los filtros de búsqueda o registre una nueva queja.</p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-[11px] font-bold text-slate-600 uppercase tracking-wider border-b border-slate-200">
                  <th className="p-3">Código</th>
                  <th className="p-3">Motivo / Queja</th>
                  <th className="p-3">Área Responsable</th>
                  <th className="p-3">Prioridad</th>
                  <th className="p-3">Estado</th>
                  <th className="p-3">Plazo</th>
                  <th className="p-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {filteredComplaints.map(c => {
                  const isSelected = c.id === selectedComplaintId;
                  const respTime = getResponseTimeText(c);
                  const isOverdue = getComplaintAlertState(c) === "OVERDUE" && c.status !== Status.RESOLVED && c.status !== Status.DISMISSED;
                  const isDueSoon = getComplaintAlertState(c) === "DUE_SOON" && c.status !== Status.RESOLVED && c.status !== Status.DISMISSED;

                  return (
                    <tr 
                      key={c.id}
                      onClick={() => onSelectComplaint(c.id)}
                      className={`hover:bg-slate-50/80 cursor-pointer transition duration-150 ${
                        isSelected ? "bg-blue-50/50 font-medium" : ""
                      } ${isOverdue ? "bg-rose-50/20" : ""}`}
                    >
                      <td className="p-3 font-mono font-bold text-slate-800">
                        <div className="flex items-center space-x-1.5">
                          <span>{c.id}</span>
                          {isOverdue && <span className="inline-block w-2 h-2 rounded-full bg-rose-600 animate-pulse" />}
                        </div>
                      </td>
                      <td className="p-3 max-w-[180px]">
                        <div className="flex items-center space-x-1.5 overflow-hidden">
                          <p className="font-bold text-slate-900 truncate">{c.title}</p>
                          {c.followUpNotes?.some(n => n.attachment) && (
                            <span className="inline-flex items-center text-[9px] font-bold bg-blue-50 text-blue-700 px-1 py-0.5 rounded border border-blue-200 shrink-0" title="Contiene documentos adjuntos de respuesta">
                              <Paperclip size={9} className="mr-0.5 text-blue-600 shrink-0" />
                              <span>Adjunto</span>
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5 space-y-0.5">
                          <div>
                            <span className="font-semibold text-slate-400">👤 Paciente:</span> {c.patientName || "Anónimo"}
                          </div>
                          <div>
                            <span className="font-semibold text-slate-400">✍️ Denunciante:</span> {c.complainantName || "Mismo Paciente"}
                            {c.complainantRelation && c.complainantRelation !== "Mismo Paciente" && (
                              <span className="text-[9px] text-blue-700 bg-blue-50/75 px-1 py-0.2 rounded ml-1 font-bold">{c.complainantRelation}</span>
                            )}
                            {c.complainantDui && (
                              <span className="font-mono text-slate-600 bg-slate-100 px-1 py-0.2 rounded ml-1 text-[9px] font-bold">🪪 DUI: {c.complainantDui}</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="p-3 max-w-[160px] truncate">
                        {getAreaFullName(c.divisionId, c.departmentId, c.unitId)}
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          c.priority === Priority.CRITICAL ? "bg-rose-100 text-rose-800" :
                          c.priority === Priority.HIGH ? "bg-orange-100 text-orange-800" :
                          c.priority === Priority.MEDIUM ? "bg-amber-100 text-amber-800" :
                          "bg-blue-100 text-blue-800"
                        }`}>
                          {c.priority}
                        </span>
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          c.status === Status.RESOLVED ? "bg-emerald-100 text-emerald-800" :
                          c.status === Status.DISMISSED ? "bg-slate-150 text-slate-700" :
                          c.status === Status.ESCALATED ? "bg-rose-100 text-rose-800" :
                          c.status === Status.IN_PROGRESS ? "bg-blue-100 text-blue-800" :
                          "bg-yellow-100 text-yellow-800"
                        }`}>
                          {c.status}
                        </span>
                      </td>
                      <td className={`p-3 font-mono text-[11px] ${respTime.color}`}>
                        {respTime.text}
                      </td>
                      <td className="p-3 text-right">
                        <ChevronRight size={16} className="text-slate-400" />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Details & Actions Sidebar */}
      <div className="lg:col-span-5 xl:col-span-4">
        {!selectedComplaint ? (
          <div className="bg-slate-50 border border-dashed border-slate-300 rounded-xl p-8 text-center text-slate-400 space-y-2">
            <Maximize2 className="mx-auto" size={28} />
            <p className="text-sm font-semibold">Detalle de la Queja</p>
            <p className="text-xs">Seleccione cualquier queja de la lista para gestionar su resolución, escalamiento jerárquico o clasificación en el SIS.</p>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <span className="text-[10px] font-mono text-slate-400 block uppercase font-bold">Código de Expediente</span>
                <h3 className="text-md font-bold text-slate-800 font-mono">{selectedComplaint.id}</h3>
              </div>
              <button 
                onClick={() => onSelectComplaint(null)}
                className="p-1 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
              >
                <X size={18} />
              </button>
            </div>

            {/* Alert Banner inside Sidebar */}
            {getComplaintAlertState(selectedComplaint) === "OVERDUE" && selectedComplaint.status !== Status.RESOLVED && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-950 flex items-start space-x-2">
                <AlertTriangle className="text-rose-600 shrink-0 mt-0.5" size={16} />
                <div className="text-xs">
                  <p className="font-bold">Alerta: ¡Plazo de resolución vencido!</p>
                  <p className="text-[11px] text-rose-700 mt-0.5">La queja debió ser resuelta antes de la fecha límite: {formatFriendlyDate(selectedComplaint.deadlineDate)}.</p>
                </div>
              </div>
            )}

            {/* Meta Details */}
            <div className="space-y-3 text-xs">
              <div>
                <h4 className="font-bold text-slate-800 text-sm leading-tight">{selectedComplaint.title}</h4>
                <p className="text-slate-600 mt-1.5 leading-relaxed text-[12px] bg-slate-50 p-3 rounded-xl border border-slate-200 max-h-[140px] overflow-y-auto">
                  {selectedComplaint.description}
                </p>
              </div>

              {/* Patient & Complainant Cards */}
              <div className="border-t border-b border-slate-100 py-3 space-y-2.5">
                {/* Paciente */}
                <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                  <div className="space-y-0.5">
                    <span className="text-[9px] text-slate-500 block uppercase font-bold tracking-wider">Paciente / Afectado</span>
                    <p className="font-bold text-slate-800 truncate text-[11px]" title={selectedComplaint.patientName || "Anónimo"}>
                      👤 {selectedComplaint.patientName || "Anónimo"}
                    </p>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[9px] text-slate-500 block uppercase font-bold tracking-wider">Contacto Paciente</span>
                    <p className="font-medium text-slate-700 truncate text-[11px]" title={selectedComplaint.patientContact}>
                      📞 {selectedComplaint.patientContact || "No registrado"}
                    </p>
                  </div>
                </div>

                {/* Denunciante / Quien pone la queja */}
                <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 bg-blue-50/40 p-3 rounded-lg border border-blue-100">
                  <div className="space-y-0.5">
                    <span className="text-[9px] text-blue-800 block uppercase font-bold tracking-wider">Quien pone queja</span>
                    <p className="font-bold text-slate-800 truncate text-[11px]" title={selectedComplaint.complainantName || "No registrado"}>
                      ✍️ {selectedComplaint.complainantName || "Anónimo"}
                    </p>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[9px] text-blue-800 block uppercase font-bold tracking-wider">DUI Denunciante</span>
                    <p className="font-mono text-slate-700 font-bold truncate text-[11px]" title={selectedComplaint.complainantDui || "No registrado"}>
                      🪪 {selectedComplaint.complainantDui || "No registrado"}
                    </p>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[9px] text-blue-800 block uppercase font-bold tracking-wider">Contacto</span>
                    <p className="font-medium text-slate-700 truncate text-[11px]" title={selectedComplaint.complainantContact || "No registrado"}>
                      📞 {selectedComplaint.complainantContact || "No registrado"}
                    </p>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[9px] text-blue-800 block uppercase font-bold tracking-wider">Relación</span>
                    <p className="font-semibold text-blue-900 truncate text-[11px]" title={selectedComplaint.complainantRelation || "No especificada"}>
                      👥 {selectedComplaint.complainantRelation || "Misma persona"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Dates */}
              <div className="grid grid-cols-2 gap-3 text-[11px]">
                <div className="space-y-1">
                  <span className="text-slate-500 block">Recepción:</span>
                  <div className="flex items-center text-slate-700 font-bold">
                    <Calendar size={12} className="mr-1 text-slate-400" />
                    <span>{formatFriendlyDate(selectedComplaint.receptionDate)}</span>
                  </div>
                </div>
                <div className="space-y-1">
                  <span className="text-slate-500 block">Fecha Límite:</span>
                  <div className="flex items-center text-slate-700 font-bold">
                    <Clock size={12} className="mr-1 text-slate-400" />
                    <span>{formatFriendlyDate(selectedComplaint.deadlineDate)}</span>
                  </div>
                </div>
              </div>

              {selectedComplaint.resolutionDate && (
                <div className="p-3 bg-emerald-50/50 border border-emerald-150 rounded-lg space-y-1.5 relative">
                  <div className="flex items-center justify-between text-emerald-800 font-bold border-b border-emerald-100 pb-1.5">
                    <div className="flex items-center">
                      <CheckCircle2 size={14} className="mr-1.5 text-emerald-600" />
                      <span>Cierre / Resolución</span>
                    </div>
                    
                    {!isEditingResolution && (
                      <div className="flex items-center space-x-1.5 text-[10px]">
                        <button
                          type="button"
                          onClick={handleStartEditResolution}
                          className="flex items-center space-x-0.5 text-blue-700 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 px-1.5 py-0.5 rounded border border-blue-200 cursor-pointer transition select-none font-semibold"
                          title="Modificar los detalles del cierre"
                        >
                          <Pencil size={9} />
                          <span>Modificar</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleReopenComplaint}
                          className="flex items-center space-x-0.5 text-rose-700 hover:text-rose-900 bg-rose-50 hover:bg-rose-100 px-1.5 py-0.5 rounded border border-rose-200 cursor-pointer transition select-none font-semibold"
                          title="Reabrir este expediente y volver a En Proceso"
                        >
                          <History size={10} />
                          <span>Reabrir</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {isEditingResolution ? (
                    <form onSubmit={handleSaveResolution} className="space-y-2 pt-1">
                      <textarea
                        required
                        rows={3}
                        value={editingResolutionText}
                        onChange={(e) => setEditingResolutionText(e.target.value)}
                        placeholder="Modifique los detalles de resolución..."
                        className="w-full px-2 py-1.5 border border-emerald-300 rounded text-[11px] bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500/20 focus:border-emerald-600 font-medium text-slate-800"
                      ></textarea>
                      <div className="flex justify-end space-x-1.5">
                        <button
                          type="button"
                          onClick={() => setIsEditingResolution(false)}
                          className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[10px] font-bold transition"
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-bold transition"
                        >
                          Guardar Cambios
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <p className="text-[10px] text-slate-400 font-mono">Resuelta el: {formatFriendlyDate(selectedComplaint.resolutionDate)}</p>
                      {selectedComplaint.resolutionDetails && (
                        <p className="text-[11px] text-slate-700 italic pt-0.5 whitespace-pre-wrap leading-relaxed break-words">
                          {selectedComplaint.resolutionDetails}
                        </p>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            {/* OBSERVACIONES DE LA RESPUESTA */}
            <div className="bg-amber-50/50 p-4 rounded-xl border border-amber-250 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-amber-200">
                <div className="flex items-center space-x-1.5">
                  <FileText size={15} className="text-amber-800 shrink-0" />
                  <h5 className="text-xs font-bold text-amber-900 uppercase tracking-wider">
                    Observaciones de la Respuesta
                  </h5>
                </div>
                {readOnly && (
                  <span className="px-2 py-0.5 text-[9px] font-bold text-amber-800 bg-amber-100/70 border border-amber-200 rounded">
                    Solo Lectura
                  </span>
                )}
              </div>
              <div className="space-y-2.5">
                <textarea
                  rows={3}
                  value={responseObservations}
                  onChange={(e) => setResponseObservations(e.target.value)}
                  disabled={readOnly}
                  placeholder={readOnly ? "No hay observaciones registradas para la respuesta." : "Escriba aquí las observaciones sobre la respuesta emitida para esta queja..."}
                  className={`w-full px-2.5 py-2 border rounded-lg text-xs font-medium text-slate-800 leading-relaxed focus:outline-none focus:ring-1 ${
                    readOnly 
                      ? "bg-slate-50 border-slate-200 cursor-not-allowed text-slate-500" 
                      : "bg-white border-amber-300 focus:ring-amber-500/20 focus:border-amber-600"
                  }`}
                ></textarea>
                {!readOnly && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleSaveResponseObservations}
                      className="flex items-center space-x-1 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 active:bg-amber-800 text-white rounded-md text-[11px] font-bold transition duration-150 select-none shadow-sm cursor-pointer"
                    >
                      <Save size={12} />
                      <span>Guardar Observaciones</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* EXPEDIENTE DE ADJUNTOS Y DOCUMENTOS OFICIALES */}
            <div className="bg-blue-50/40 p-4 rounded-xl border border-blue-200 space-y-3">
              <div className="flex items-center space-x-1.5 pb-2 border-b border-blue-200">
                <Paperclip size={15} className="text-blue-600 shrink-0" />
                <h5 className="text-xs font-bold text-blue-900 uppercase tracking-wider">
                  Expediente de Documentos Oficiales ({allAttachments.length})
                </h5>
              </div>

              {allAttachments.length === 0 ? (
                <div className="text-center py-4 bg-white/50 rounded-lg border border-dashed border-blue-200">
                  <p className="text-[11px] font-bold text-slate-700 px-2">
                    Sin Documentos Adjuntos
                  </p>
                  <p className="text-[10px] text-slate-500 italic mt-0.5 px-2">
                    No se han adjuntado archivos todavía.
                  </p>
                  <p className="text-[9px] text-slate-400 mt-1.5 px-2">
                    Puede documentar una nota y adjuntar oficios o cartas escaneadas en la sección de "Bitácora de Seguimiento" abajo.
                  </p>
                </div>
              ) : (
                <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                  {allAttachments.map((att, idx) => (
                    <div key={idx} className="bg-white p-3 rounded-lg border border-blue-100 shadow-xs hover:border-blue-300 transition-all space-y-1.5 text-[11px]">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900 truncate pr-2 max-w-[170px]" title={att.name}>
                          📄 {att.name}
                        </span>
                        <span className="text-[9px] text-slate-400 font-mono shrink-0">
                          ({(att.size / 1024).toFixed(1)} KB)
                        </span>
                      </div>
                      
                      <div className="text-[10px] text-slate-600 bg-slate-50 p-2 rounded border border-slate-150 leading-relaxed text-xs">
                        <span className="font-bold text-slate-700">{att.noteAuthor}:</span> "{att.noteText}"
                      </div>

                      <div className="flex items-center justify-between pt-1.5 border-t border-slate-100 text-[10px]">
                        <span className="text-slate-400 font-mono">{formatFriendlyDate(att.noteDate)}</span>
                        <div className="flex items-center space-x-2.5">
                          {att.base64 && (
                            <button
                              type="button"
                              onClick={() => setPreviewAttachment({
                                name: att.name,
                                size: att.size,
                                type: att.type,
                                base64: att.base64
                              })}
                              className="text-blue-600 hover:text-blue-800 font-bold hover:underline flex items-center space-x-1 cursor-pointer select-none"
                            >
                              <Eye size={12} className="text-blue-600" />
                              <span>Ver Visor</span>
                            </button>
                          )}
                          <span className="text-slate-300">|</span>
                          {att.base64 && (
                            <a
                              href={att.base64}
                              download={att.name}
                              className="text-blue-600 hover:text-blue-800 font-bold hover:underline flex items-center space-x-1 cursor-pointer select-none"
                            >
                              <Download size={12} className="text-blue-600" />
                              <span>Descargar</span>
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Escalation Hierarchy visual step */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
              <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Línea de Escalación Hospitalaria
              </h5>
              
              {selectedComplaint.isSisBacklog ? (
                <div className="text-[11px] text-indigo-700 font-medium bg-indigo-50 p-2.5 rounded border border-indigo-100">
                  ⚠️ Esta queja requiere clasificación de área en el SIS antes de poder iniciar su ciclo de escalación jerárquica.
                </div>
              ) : (
                <div className="relative pl-5 space-y-3">
                  {/* Vertical connector line */}
                  <div className="absolute left-[7px] top-2 bottom-2 w-0.5 bg-blue-600/30" />
                  
                  {getEscalationPath(
                    selectedComplaint.divisionId,
                    selectedComplaint.departmentId,
                    selectedComplaint.unitId
                  ).map((step, idx, arr) => {
                    const isCurrent = idx === selectedComplaint.escalationCount;
                    const isPassed = idx < selectedComplaint.escalationCount;
                    
                    return (
                      <div key={idx} className="relative flex items-start text-[11px]">
                        {/* Circle marker */}
                        <div className={`absolute -left-[23px] mt-1 w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center ${
                          isCurrent ? "bg-blue-600 border-blue-600 animate-pulse text-[8px] text-white" :
                          isPassed ? "bg-emerald-500 border-emerald-500" : "bg-white border-gray-300"
                        }`} />
                        
                        <div className="min-w-0 flex-1">
                          <p className={`font-semibold truncate ${
                            isCurrent ? "text-blue-700 font-bold" :
                            isPassed ? "text-slate-400 line-through" : "text-slate-500"
                          }`}>
                            {step}
                          </p>
                          {isCurrent && (
                            <span className="inline-block px-1.5 py-0.5 text-[9px] font-bold rounded bg-blue-100 text-blue-800 mt-0.5">
                              Nivel de Responsabilidad Actual
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Bitácora de Seguimiento y Respuesta */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
              <div className="flex items-center space-x-1.5 pb-2 border-b border-slate-200">
                <History size={14} className="text-blue-600 shrink-0" />
                <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Bitácora de Seguimiento y Respuesta
                </h5>
              </div>

              {/* List of Notes */}
              <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
                {(!selectedComplaint.followUpNotes || selectedComplaint.followUpNotes.length === 0) ? (
                  <p className="text-[11px] text-slate-400 italic text-center py-2">
                    No hay notas de seguimiento registradas. Documente avances, llamadas o respuestas abajo.
                  </p>
                ) : (
                  selectedComplaint.followUpNotes.map((note) => (
                    <div key={note.id} className="bg-white p-2.5 rounded-lg border border-slate-200 shadow-sm space-y-1 text-[11px]">
                      <div className="flex justify-between items-center text-[10px] text-slate-400 font-mono font-semibold">
                        <span className="text-blue-700">{note.author}</span>
                        <span>{formatFriendlyDate(note.date)}</span>
                      </div>
                      <p className="text-slate-700 leading-relaxed break-words whitespace-pre-wrap">
                        {note.text}
                      </p>
                      {note.attachment && (
                        <div className="mt-1.5 flex items-center justify-between p-1.5 bg-slate-50 border border-slate-150 rounded text-[10px]">
                          <div className="flex items-center space-x-1 truncate mr-2">
                            <Paperclip size={11} className="text-blue-500 shrink-0" />
                            <span className="font-semibold text-slate-700 truncate" title={note.attachment.name}>
                              {note.attachment.name}
                            </span>
                            <span className="text-[9px] text-slate-400 font-mono shrink-0">
                              ({(note.attachment.size / 1024).toFixed(1)} KB)
                            </span>
                          </div>
                          {note.attachment.base64 && (
                            <div className="flex items-center space-x-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => setPreviewAttachment(note.attachment!)}
                                className="text-blue-600 hover:text-blue-800 flex items-center space-x-0.5 font-bold hover:underline cursor-pointer select-none"
                              >
                                <Eye size={11} />
                                <span>Visualizar</span>
                              </button>
                              <span className="text-slate-300">|</span>
                              <a
                                href={note.attachment.base64}
                                download={note.attachment.name}
                                className="text-blue-600 hover:text-blue-800 flex items-center space-x-0.5 font-bold hover:underline"
                              >
                                <Download size={11} />
                                <span>Descargar</span>
                              </a>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              {/* Form to add a new note */}
              {!readOnly && selectedComplaint.status !== Status.RESOLVED && selectedComplaint.status !== Status.DISMISSED && (
                <form onSubmit={handleAddFollowUpNote} className="space-y-2 border-t border-slate-200 pt-3">
                  {/* ALERTA DE PACIENTE ASOCIADO */}
                  <div className="bg-amber-50/70 border border-amber-200 p-2.5 rounded-lg text-[10.5px] text-slate-800 space-y-1">
                    <div className="flex items-center space-x-1 font-bold text-amber-800">
                      <AlertTriangle size={13} className="shrink-0 text-amber-600" />
                      <span>Expediente de Paciente Asociado:</span>
                    </div>
                    <div className="bg-white/90 p-1.5 rounded border border-amber-100 font-medium text-slate-700">
                      👤 <span className="font-bold text-slate-900">{selectedComplaint.patientName || "Paciente Anónimo / No Registrado"}</span>
                      {selectedComplaint.patientContact && <span className="text-slate-500"> (Contacto: {selectedComplaint.patientContact})</span>}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    <div className="col-span-2">
                      <input
                        type="text"
                        placeholder="Su Nombre / Cargo (Ej: Dr. Delgado, UOC)"
                        value={newNoteAuthor}
                        onChange={(e) => setNewNoteAuthor(e.target.value)}
                        className="w-full px-2 py-1 border border-slate-300 rounded text-[11px] bg-white focus:outline-none focus:ring-1 focus:ring-blue-500/20 focus:border-blue-600"
                      />
                    </div>
                    <div className="col-span-1 text-right">
                      <button
                        type="submit"
                        className="w-full py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-[11px] font-bold transition duration-150"
                      >
                        Añadir Nota
                      </button>
                    </div>
                  </div>
                  <textarea
                    required
                    rows={2}
                    value={newNoteText}
                    onChange={(e) => setNewNoteText(e.target.value)}
                    placeholder="Documente la respuesta, avance o llamada realizada..."
                    className="w-full px-2 py-1.5 border border-slate-300 rounded text-[11px] bg-white focus:outline-none focus:ring-1 focus:ring-blue-500/20 focus:border-blue-600"
                  ></textarea>

                  {/* ADJUNTAR DOCUMENTO DE RESPUESTA OFICIAL */}
                  <div className="flex items-center justify-between border border-dashed border-slate-300 p-2 rounded-lg bg-white">
                    <div className="flex items-center space-x-1.5 overflow-hidden">
                      <Paperclip size={13} className="text-slate-400 shrink-0" />
                      {attachedFile ? (
                        <div className="flex items-center space-x-1 overflow-hidden">
                          <span className="text-[10.5px] font-medium text-blue-700 truncate max-w-[140px]">
                            {attachedFile.name}
                          </span>
                          <span className="text-[9px] text-slate-400 font-mono">
                            ({(attachedFile.size / 1024).toFixed(1)} KB)
                          </span>
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-400 italic">
                          ¿Adjuntar documento oficial de respuesta?
                        </span>
                      )}
                    </div>
                    {attachedFile ? (
                      <button
                        type="button"
                        onClick={() => setAttachedFile(null)}
                        className="text-[9px] text-red-600 hover:text-red-800 font-bold px-1.5 py-0.5 rounded bg-red-50 hover:bg-red-100 transition"
                      >
                        Quitar
                      </button>
                    ) : (
                      <label className="text-[10px] text-blue-600 hover:text-blue-800 font-bold px-2 py-1 rounded bg-blue-50 hover:bg-blue-100 cursor-pointer transition select-none">
                        Adjuntar...
                        <input
                          type="file"
                          className="hidden"
                          onChange={handleAttachedFileChange}
                          accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.xlsx,.xls"
                        />
                      </label>
                    )}
                  </div>

                  {/* CASILLA DE CONSIGNACIÓN COMO RESUELTA */}
                  <div className="pt-1">
                    <label className="flex items-center space-x-2 text-slate-700 select-none cursor-pointer p-1.5 bg-emerald-50/50 hover:bg-emerald-50 rounded border border-emerald-200 transition-colors">
                      <input
                        type="checkbox"
                        checked={markAsResolved}
                        onChange={(e) => setMarkAsResolved(e.target.checked)}
                        className="rounded text-emerald-600 focus:ring-emerald-500 w-3.5 h-3.5"
                      />
                      <span className="text-[10px] text-emerald-800 font-bold">
                        ¿Consignar esta queja como RESUELTA definitivamente con esta respuesta?
                      </span>
                    </label>
                  </div>
                </form>
              )}
            </div>

            {/* Action Buttons inside details sidebar */}
            <div className="border-t border-slate-100 pt-4 space-y-3">
              
              {readOnly && (
                <div className="bg-slate-50 border border-slate-200 text-slate-600 rounded-xl p-3.5 text-center text-xs leading-relaxed space-y-1.5 shadow-xs">
                  <div className="flex items-center justify-center space-x-1.5 font-bold text-slate-700">
                    <Eye size={15} className="text-blue-600 shrink-0" />
                    <span>Modo Solo Lectura Activado</span>
                  </div>
                  <p className="text-[10px] text-slate-500 leading-normal">
                    Como autoridad u observador, usted tiene acceso a la visualización completa del expediente, pero las opciones de edición, asignación, notas, resolución y administración están deshabilitadas.
                  </p>
                </div>
              )}

              {/* SECTION: SIS Backlog Classification Panel */}
              {!readOnly && selectedComplaint.isSisBacklog && (
                <form onSubmit={handleClassifySis} className="p-3.5 bg-indigo-50/70 rounded-xl border border-indigo-100 space-y-3">
                  <div className="flex items-center text-indigo-950 font-bold text-xs">
                    <Sparkles size={14} className="mr-1.5 text-indigo-600 animate-bounce" />
                    <span>Clasificar Área (Triaje SIS)</span>
                  </div>
                  
                  {selectedComplaint.sisNotes && (
                    <div className="bg-indigo-100/50 p-2 rounded text-[10px] text-indigo-950 leading-relaxed">
                      <strong>Nota SIS:</strong> {selectedComplaint.sisNotes}
                    </div>
                  )}

                  <div className="space-y-2">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase block">División Responsable</label>
                      <select 
                        required
                        value={classificationDivision}
                        onChange={(e) => {
                          setClassificationDivision(e.target.value);
                          setClassificationDept("");
                          setClassificationUnit("");
                        }}
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                      >
                        <option value="">-- Seleccionar División --</option>
                        {ORGANIGRAMA.filter(d => d.id !== "sis").map(div => (
                          <option key={div.id} value={div.id}>{div.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase block">
                        Departamento {classDeptOptions.length === 0 && "(No aplica)"}
                      </label>
                      <select 
                        disabled={classDeptOptions.length === 0}
                        value={classificationDept}
                        onChange={(e) => {
                          setClassificationDept(e.target.value);
                          setClassificationUnit("");
                        }}
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs bg-white disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                      >
                        <option value="">-- Seleccionar --</option>
                        {classDeptOptions.map(dept => (
                          <option key={dept.id} value={dept.id}>{dept.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase block">
                        Unidad o Área {classUnitOptions.length === 0 && "(No aplica)"}
                      </label>
                      <select 
                        disabled={classUnitOptions.length === 0}
                        value={classificationUnit}
                        onChange={(e) => setClassificationUnit(e.target.value)}
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs bg-white disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                      >
                        <option value="">-- Seleccionar --</option>
                        {classUnitOptions.map(unit => (
                          <option key={unit.id} value={unit.id}>{unit.name}</option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold shadow-sm transition"
                    >
                      Asignar Área y Sacar de SIS
                    </button>
                  </div>
                </form>
              )}

              {/* General Actions if Active */}
              {!readOnly && selectedComplaint.status !== Status.RESOLVED && selectedComplaint.status !== Status.DISMISSED && (
                <div className="space-y-2.5">
                  {/* Escalar Button */}
                  {!selectedComplaint.isSisBacklog && (
                    <button
                      onClick={handleEscalate}
                      className="w-full py-2.5 px-3 text-xs font-bold text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg flex items-center justify-center space-x-1.5 transition duration-150"
                    >
                      <ArrowUpRight size={14} />
                      <span>Escalar a Instancia Superior</span>
                    </button>
                  )}

                  {/* Resolution Input Drawer Form */}
                  <form onSubmit={handleResolve} className="space-y-2 p-3.5 bg-emerald-50/40 rounded-xl border border-emerald-150">
                    <div className="flex items-center text-emerald-950 font-bold text-xs">
                      <FileCheck size={14} className="mr-1.5 text-emerald-600" />
                      <span>Resolver / Cerrar Expediente</span>
                    </div>
                    <textarea
                      required
                      rows={2}
                      value={resolutionDetails}
                      onChange={(e) => setResolutionDetails(e.target.value)}
                      placeholder="Escriba las acciones correctivas tomadas..."
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                    ></textarea>
                    <div className="flex space-x-2">
                      <button
                        type="submit"
                        className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition duration-150"
                      >
                        Marcar Resuelta
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowDismissForm(!showDismissForm);
                          setDismissReason("");
                        }}
                        className={`px-3 py-2 rounded-lg text-xs font-bold transition duration-150 ${
                          showDismissForm 
                            ? "bg-slate-300 text-slate-800 hover:bg-slate-400" 
                            : "bg-rose-100 hover:bg-rose-200 text-rose-800"
                        }`}
                      >
                        {showDismissForm ? "Cancelar" : "No Procede"}
                      </button>
                    </div>
                  </form>

                  {/* Inline Dismiss Justification Form */}
                  {showDismissForm && (
                    <div className="space-y-2 p-3.5 bg-rose-50/50 rounded-xl border border-rose-150 animate-in slide-in-from-top-1 duration-150">
                      <div className="flex items-center text-rose-950 font-bold text-xs">
                        <XCircle size={14} className="mr-1.5 text-rose-600" />
                        <span>Justificación de "No Procede"</span>
                      </div>
                      <textarea
                        required
                        rows={2}
                        value={dismissReason}
                        onChange={(e) => setDismissReason(e.target.value)}
                        placeholder="Escriba el motivo formal por el cual esta queja se descarta o no procede..."
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-650"
                      ></textarea>
                      <button
                        type="button"
                        onClick={handleDismiss}
                        className="w-full py-2 bg-rose-700 hover:bg-rose-850 text-white rounded-lg text-xs font-bold transition duration-150 shadow-xs"
                      >
                        Confirmar Desestimación (No Procede)
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Administration / Modification Controls */}
            {!readOnly && (
              <div className="border-t border-slate-100 pt-4 space-y-2.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block px-1">Control de Administración</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onEditComplaint && onEditComplaint(selectedComplaint)}
                    className="py-2 px-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg text-xs font-bold transition duration-150 flex items-center justify-center space-x-1.5 cursor-pointer"
                  >
                    <Pencil size={12} className="text-slate-500" />
                    <span>Modificar Queja</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteComplaint && onDeleteComplaint(selectedComplaint.id)}
                    className="py-2 px-3 bg-rose-50 hover:bg-rose-100 border border-rose-100 text-rose-700 rounded-lg text-xs font-bold transition duration-150 flex items-center justify-center space-x-1.5 cursor-pointer"
                  >
                    <Trash2 size={12} className="text-rose-500" />
                    <span>Eliminar Registro</span>
                  </button>
                </div>
              </div>
            )}

          </div>
        )}
      </div>

      {/* Custom Confirmation/Notification Modal */}
      <ConfirmationModal
        isOpen={modalConfig.isOpen}
        title={modalConfig.title}
        message={modalConfig.message}
        confirmText={modalConfig.confirmText}
        cancelText={modalConfig.cancelText}
        type={modalConfig.type}
        onConfirm={modalConfig.onConfirm}
        onCancel={closeModal}
      />

      {/* Modal de Previsualización de Adjunto de Respuesta */}
      {previewAttachment && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 md:p-6 transition-all duration-200">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in duration-150">
            {/* Header */}
            <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center space-x-2.5 overflow-hidden">
                <Paperclip size={18} className="text-blue-400 shrink-0" />
                <div className="overflow-hidden">
                  <h3 className="font-bold text-sm md:text-base truncate" title={previewAttachment.name}>
                    {previewAttachment.name}
                  </h3>
                  <p className="text-[10px] text-slate-400 font-mono">
                    Formato: {previewAttachment.type || "Desconocido"} • Tamaño: {(previewAttachment.size / 1024).toFixed(1)} KB
                  </p>
                </div>
              </div>
              
              <div className="flex items-center space-x-3 shrink-0">
                {previewAttachment.base64 && (
                  <a
                    href={previewAttachment.base64}
                    download={previewAttachment.name}
                    className="flex items-center space-x-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition cursor-pointer select-none"
                  >
                    <Download size={13} />
                    <span className="hidden sm:inline">Descargar Archivo</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setPreviewAttachment(null)}
                  className="p-1.5 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Content Preview Container */}
            <div className="p-6 bg-slate-100 flex-1 overflow-y-auto flex flex-col items-center justify-center min-h-[300px] max-h-[65vh]">
              {previewAttachment.base64 ? (
                previewAttachment.type.startsWith("image/") ? (
                  // Image Previewer with custom elegant framing
                  <div className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-md max-w-full">
                    <img
                      src={previewAttachment.base64}
                      alt={previewAttachment.name}
                      className="max-w-full max-h-[55vh] object-contain rounded-lg"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                ) : previewAttachment.type === "application/pdf" || previewAttachment.name.toLowerCase().endsWith(".pdf") ? (
                  // PDF Interactive Embedding with multi-layer fallback
                  <div className="w-full h-full min-h-[500px] flex flex-col space-y-3">
                    <div className="flex-1 bg-white rounded-xl border border-slate-200 shadow-inner overflow-hidden relative">
                      <object
                        data={previewAttachment.base64}
                        type="application/pdf"
                        className="w-full h-full rounded-xl"
                      >
                        <iframe
                          src={previewAttachment.base64}
                          className="w-full h-full border-0 rounded-xl"
                          title="Visor de PDF"
                        >
                          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-4">
                            <div className="p-4 bg-rose-50 text-rose-600 rounded-full">
                              <AlertTriangle size={32} />
                            </div>
                            <div>
                              <p className="font-bold text-slate-800">No se pudo cargar el visor embebido</p>
                              <p className="text-xs text-slate-500 mt-1 max-w-md">
                                Su navegador o entorno de visualización restringe la renderización directa de archivos PDF en base64.
                              </p>
                            </div>
                            <a
                              href={previewAttachment.base64}
                              download={previewAttachment.name}
                              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg shadow-sm transition"
                            >
                              Descargar para visualizar localmente
                            </a>
                          </div>
                        </iframe>
                      </object>
                    </div>
                  </div>
                ) : (
                  // Elegant Fallback card for Office documents, text files, spreadsheet or binary assets
                  <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-md max-w-md w-full text-center space-y-4">
                    <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto shadow-sm">
                      <FileText size={32} />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-800 text-base">{previewAttachment.name}</h4>
                      <p className="text-xs text-slate-400 mt-1 font-mono">{previewAttachment.type || "Documento / Archivo binario"}</p>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Este documento oficial ha sido asociado exitosamente a este expediente. Para archivos de formato Word, Excel o binarios, por favor utilice el botón de descarga para abrirlos en su suite de oficina.
                    </p>
                    <div className="pt-2">
                      <a
                        href={previewAttachment.base64}
                        download={previewAttachment.name}
                        className="inline-flex items-center space-x-1.5 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition shadow-md"
                      >
                        <Download size={14} />
                        <span>Descargar y Abrir</span>
                      </a>
                    </div>
                  </div>
                )
              ) : (
                <div className="text-center p-6 text-slate-500">
                  <AlertTriangle size={24} className="mx-auto text-amber-500 mb-2" />
                  <p className="text-xs font-semibold">No hay contenido disponible para este adjunto.</p>
                </div>
              )}
            </div>

            {/* Footer containing quick helpful info */}
            <div className="bg-slate-50 px-5 py-3.5 flex items-center justify-between border-t border-slate-200 text-[11px] text-slate-400 font-medium">
              <span>Expediente de Queja ID: <span className="font-mono font-bold text-slate-500">{selectedComplaint?.id}</span></span>
              <span>Paciente: <span className="font-bold text-slate-500">{selectedComplaint?.patientName || "Anónimo"}</span></span>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
