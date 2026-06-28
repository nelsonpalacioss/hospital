import React, { useState, useEffect } from "react";
import { Complaint, Priority, Status } from "../types";
import { ORGANIGRAMA } from "../data/organigrama";
import { TODAY } from "../utils/dateUtils";
import { 
  PlusCircle, 
  Archive, 
  User, 
  Calendar, 
  HelpCircle, 
  FileText, 
  Tag, 
  FileSearch,
  AlertTriangle,
  Paperclip
} from "lucide-react";

interface ComplaintFormProps {
  onSubmit: (complaint: Omit<Complaint, "id">) => void;
  initialComplaint?: Complaint; // for editing
  onCancel?: () => void;
  complaints?: Complaint[];
}

export default function ComplaintForm({ onSubmit, initialComplaint, onCancel, complaints }: ComplaintFormProps) {
  const [title, setTitle] = useState(initialComplaint?.title || "");
  const [description, setDescription] = useState(initialComplaint?.description || "");
  const [patientName, setPatientName] = useState(initialComplaint?.patientName || "");
  const [patientContact, setPatientContact] = useState(initialComplaint?.patientContact || "");
  
  // Datos de quien interpone la queja (Denunciante)
  const [complainantName, setComplainantName] = useState(initialComplaint?.complainantName || "");
  const [complainantContact, setComplainantContact] = useState(initialComplaint?.complainantContact || "");
  const [complainantRelation, setComplainantRelation] = useState(initialComplaint?.complainantRelation || "");
  const [complainantDui, setComplainantDui] = useState(initialComplaint?.complainantDui || "");

  const [receptionDate, setReceptionDate] = useState(initialComplaint?.receptionDate || TODAY);
  const [priority, setPriority] = useState<Priority>(initialComplaint?.priority || Priority.HIGH);
  const [status, setStatus] = useState<Status>(initialComplaint?.status || Status.PENDING);

  // Find potential matching existing patient to avoid duplication of contact information
  const matchingPatient = React.useMemo(() => {
    if (!complaints || !patientName.trim() || patientName.trim().toLowerCase() === "anónimo" || patientName.trim().toLowerCase() === "anonimo") {
      return null;
    }
    return complaints.find(c => 
      c.patientName && 
      c.patientName.toLowerCase().trim() === patientName.toLowerCase().trim() &&
      c.patientContact && 
      c.patientContact.trim() !== ""
    );
  }, [complaints, patientName]);
  
  // SIS backlog toggle
  const [isSisBacklog, setIsSisBacklog] = useState(initialComplaint?.isSisBacklog || false);
  const [sisNotes, setSisNotes] = useState(initialComplaint?.sisNotes || "");

  // Area Selection Hierarchy
  const [selectedDivision, setSelectedDivision] = useState(initialComplaint?.divisionId || "");
  const [selectedDepartment, setSelectedDepartment] = useState(initialComplaint?.departmentId || "");
  const [selectedUnit, setSelectedUnit] = useState(initialComplaint?.unitId || "");

  // Calculated deadline
  const [deadlineDate, setDeadlineDate] = useState(initialComplaint?.deadlineDate || "");
  const [formError, setFormError] = useState<string | null>(null);

  const [attachedFile, setAttachedFile] = useState<{
    name: string;
    size: number;
    type: string;
    base64?: string;
  } | null>(initialComplaint?.attachment || null);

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

  // Calculate recommendation of deadline when receptionDate or priority changes
  useEffect(() => {
    if (initialComplaint) return; // don't override existing deadline if editing
    
    let daysToAdd = 1; // All priorities have exactly 24 hours to respond
    const baseDate = new Date(receptionDate);
    baseDate.setDate(baseDate.getDate() + daysToAdd);
    
    // format as YYYY-MM-DD
    const yyyy = baseDate.getFullYear();
    const mm = String(baseDate.getMonth() + 1).padStart(2, "0");
    const dd = String(baseDate.getDate()).padStart(2, "0");
    setDeadlineDate(`${yyyy}-${mm}-${dd}`);
  }, [receptionDate, priority, initialComplaint]);

  // Handle Division Change: reset dependent fields
  const handleDivisionChange = (divisionId: string) => {
    setSelectedDivision(divisionId);
    setSelectedDepartment("");
    setSelectedUnit("");
    setFormError(null);
  };

  // Handle Department Change
  const handleDepartmentChange = (deptId: string) => {
    setSelectedDepartment(deptId);
    setSelectedUnit("");
    setFormError(null);
  };

  // Auto configure for SIS mode
  useEffect(() => {
    if (isSisBacklog) {
      setSelectedDivision("sis");
      setSelectedDepartment("");
      setSelectedUnit("pend_sis");
    } else if (selectedDivision === "sis") {
      // If we uncheck SIS but we are still in the 'sis' division, reset
      setSelectedDivision("");
      setSelectedUnit("");
    }
    setFormError(null);
  }, [isSisBacklog]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setFormError("Por favor complete los campos obligatorios: Título y Descripción de la queja.");
      return;
    }

    if (!selectedDivision) {
      setFormError("Por favor asigne una División responsable o active el modo de catalogación SIS.");
      return;
    }

    setFormError(null);

    onSubmit({
      title,
      description,
      patientName: patientName.trim() ? patientName.trim() : "Anónimo",
      patientContact: patientContact.trim() ? patientContact.trim() : undefined,
      complainantName: complainantName.trim() ? complainantName.trim() : undefined,
      complainantContact: complainantContact.trim() ? complainantContact.trim() : undefined,
      complainantRelation: complainantRelation.trim() ? complainantRelation.trim() : undefined,
      complainantDui: complainantDui.trim() ? complainantDui.trim() : undefined,
      receptionDate,
      deadlineDate,
      priority,
      status,
      divisionId: selectedDivision,
      departmentId: selectedDepartment || undefined,
      unitId: selectedUnit || undefined,
      isSisBacklog,
      sisNotes: isSisBacklog ? (sisNotes.trim() ? sisNotes.trim() : "Pendiente de revisar en el SIS") : undefined,
      escalationCount: initialComplaint?.escalationCount || 0,
      resolutionDetails: initialComplaint?.resolutionDetails,
      resolutionDate: initialComplaint?.resolutionDate,
      attachment: attachedFile || undefined
    });
  };

  // Active Division options based on Organigrama
  const divisionOptions = ORGANIGRAMA.filter(div => div.id !== "sis");
  const selectedDivisionData = ORGANIGRAMA.find(div => div.id === selectedDivision);
  
  // Active Departments
  const departmentOptions = selectedDivisionData?.departments || [];
  
  // Active Units: either direct or nested inside department
  let unitOptions: { id: string; name: string }[] = [];
  if (selectedDivisionData) {
    if (selectedDepartment) {
      const dept = selectedDivisionData.departments?.find(d => d.id === selectedDepartment);
      unitOptions = dept?.units || [];
    } else {
      unitOptions = selectedDivisionData.units || [];
    }
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm max-w-4xl mx-auto overflow-hidden">
      <div className="bg-slate-850 px-6 py-4 text-white flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <PlusCircle size={20} className="text-blue-400" />
          <h3 className="font-bold text-lg">
            {initialComplaint ? `Modificar Queja ${initialComplaint.id}` : "Registrar Nueva Queja"}
          </h3>
        </div>
        <p className="text-slate-300 text-xs font-semibold">Hospital Nacional Zacamil - SIS</p>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-6 text-slate-800">
        
        {/* Toggle SIS backlog queue */}
        {!initialComplaint && (
          <div className="p-4 bg-indigo-50/70 border border-indigo-150 rounded-xl flex items-start space-x-3">
            <input 
              id="sis-toggle"
              type="checkbox" 
              checked={isSisBacklog}
              onChange={(e) => setIsSisBacklog(e.target.checked)}
              className="mt-1 h-4.5 w-4.5 rounded border-indigo-350 text-indigo-600 focus:ring-indigo-500"
            />
            <div className="flex-1 min-w-0">
              <label htmlFor="sis-toggle" className="text-sm font-bold text-indigo-950 flex items-center cursor-pointer select-none">
                <Archive size={16} className="mr-1.5 text-indigo-600" />
                Registrar de forma simplificada para el SIS (Pendiente de Clasificar)
              </label>
              <p className="text-xs text-indigo-700 mt-1">
                Active esta opción si no tiene claro el departamento o unidad responsable exacta. La queja se guardará en la bandeja SIS y podrá catalogarse más adelante mediante auditoría médica.
              </p>
            </div>
          </div>
        )}

        {/* Section 1: General Info */}
        <div className="space-y-4">
          <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wider border-b border-slate-100 pb-1 flex items-center">
            <FileText size={16} className="mr-1.5 text-blue-600" />
            Información de la Queja
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2 space-y-1">
              <label className="text-xs font-bold text-slate-650">Título Breve / Motivo <span className="text-rose-500">*</span></label>
              <input 
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej. Espera prolongada en sala de espera, Falta de insumos, etc."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-700"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-655">Prioridad / Nivel de Severidad</label>
              <select 
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-700"
              >
                <option value={Priority.LOW}>{Priority.LOW} (24 horas)</option>
                <option value={Priority.MEDIUM}>{Priority.MEDIUM} (24 horas)</option>
                <option value={Priority.HIGH}>{Priority.HIGH} (24 horas - Por defecto)</option>
                <option value={Priority.CRITICAL}>{Priority.CRITICAL} (24 horas)</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-655">Descripción Detallada del Incidente <span className="text-rose-500">*</span></label>
            <textarea 
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describa claramente los hechos, personas involucradas, fechas, y cualquier dato que ayude a auditar el incidente..."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-700"
            ></textarea>
          </div>

          {/* Adjunto de la Inconformidad */}
          <div className="space-y-1 pt-1">
            <label className="text-xs font-bold text-slate-655 flex items-center gap-1">
              <Paperclip size={14} className="text-blue-600" />
              <span>Documento de Respaldo / Adjunto Inicial (Opcional)</span>
            </label>
            <div className="flex items-center justify-between border border-dashed border-slate-300 p-3 rounded-lg bg-slate-50/50">
              <div className="flex items-center space-x-2 overflow-hidden">
                <FileText size={18} className="text-slate-400 shrink-0" />
                {attachedFile ? (
                  <div className="flex items-center space-x-1.5 overflow-hidden">
                    <span className="text-xs font-bold text-blue-700 truncate max-w-[250px]">
                      {attachedFile.name}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      ({(attachedFile.size / 1024).toFixed(1)} KB)
                    </span>
                  </div>
                ) : (
                  <span className="text-xs text-slate-500 italic">
                    ¿Desea adjuntar una carta de queja, foto, PDF o correo de inconformidad?
                  </span>
                )}
              </div>
              {attachedFile ? (
                <button
                  type="button"
                  onClick={() => setAttachedFile(null)}
                  className="text-xs text-red-600 hover:text-red-800 font-bold px-2 py-1 rounded bg-red-50 hover:bg-red-100 transition"
                >
                  Quitar
                </button>
              ) : (
                <label className="text-xs text-blue-600 hover:text-blue-800 font-bold px-3 py-1.5 rounded bg-blue-50 hover:bg-blue-100 cursor-pointer transition select-none">
                  Adjuntar Archivo...
                  <input
                    type="file"
                    className="hidden"
                    onChange={handleAttachedFileChange}
                    accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.xlsx,.xls"
                  />
                </label>
              )}
            </div>
          </div>
        </div>

        {/* Section 2: Patient & Complainant Info */}
        <div className="space-y-5">
          <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wider border-b border-slate-100 pb-1 flex items-center">
            <User size={16} className="mr-1.5 text-blue-600" />
            Datos de las Personas Involucradas
          </h4>

          {/* 2.1 Datos del Paciente */}
          <div className="p-4 bg-slate-50/50 rounded-xl border border-slate-200/65 space-y-3">
            <h5 className="text-xs font-bold text-slate-600 uppercase tracking-wider flex items-center">
              <span>1. Datos del Paciente o Afectado Directo</span>
            </h5>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-655">Nombre Completo del Paciente</label>
                <input 
                  type="text"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  placeholder="Dejar vacío para registrar como 'Anónimo'"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-700"
                />
                {matchingPatient && patientContact !== matchingPatient.patientContact && (
                  <div className="mt-1.5 text-[11px] text-blue-800 bg-blue-50/70 p-2.5 rounded-lg border border-blue-150/70 flex items-center justify-between">
                    <span>
                      💡 <strong>{matchingPatient.patientName}</strong> ya existe con contacto: <span className="font-mono bg-white px-1.5 py-0.5 rounded border border-slate-200">{matchingPatient.patientContact}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setPatientContact(matchingPatient.patientContact || "")}
                      className="px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded text-[10px] cursor-pointer shrink-0 transition"
                    >
                      Usar contacto
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-655">Contacto del Paciente (Teléfono o Correo)</label>
                <input 
                  type="text"
                  value={patientContact}
                  onChange={(e) => setPatientContact(e.target.value)}
                  placeholder="Ej. +503 7000-0000 o correo@servidor.com"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-700"
                />
              </div>
            </div>
          </div>

          {/* 2.2 Datos del Denunciante */}
          <div className="p-4 bg-blue-50/20 rounded-xl border border-blue-100/80 space-y-3">
            <div className="flex items-center justify-between">
              <h5 className="text-xs font-bold text-blue-800 uppercase tracking-wider">
                2. Datos de quien interpone la queja (Denunciante)
              </h5>
              <button
                type="button"
                onClick={() => {
                  setComplainantName(patientName || "El mismo paciente");
                  setComplainantContact(patientContact);
                  setComplainantRelation("Mismo Paciente");
                }}
                className="text-[10px] font-bold text-blue-700 hover:text-blue-950 bg-blue-50 hover:bg-blue-100 px-2 py-1 rounded border border-blue-200 transition cursor-pointer select-none"
                title="Copiar datos del paciente si es la misma persona"
              >
                Es el mismo paciente
              </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-655">Nombre de quien pone la queja</label>
                <input 
                  type="text"
                  value={complainantName}
                  onChange={(e) => setComplainantName(e.target.value)}
                  placeholder="Ej. Juan Pérez (Dejar vacío si es anónimo)"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-700"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-655">Contacto del Denunciante</label>
                <input 
                  type="text"
                  value={complainantContact}
                  onChange={(e) => setComplainantContact(e.target.value)}
                  placeholder="Teléfono o correo de contacto"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-700"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-655">DUI de quien pone la queja</label>
                <input 
                  type="text"
                  value={complainantDui}
                  onChange={(e) => {
                    // Simple El Salvador DUI Autoformatting (########-#)
                    let val = e.target.value.replace(/[^0-9-]/g, "");
                    if (val.length === 9 && !val.includes("-")) {
                      val = val.slice(0, 8) + "-" + val.slice(8);
                    }
                    setComplainantDui(val);
                  }}
                  maxLength={10}
                  placeholder="Ej. 01234567-8"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-700 font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-655">Relación con el Paciente</label>
                <select 
                  value={complainantRelation}
                  onChange={(e) => setComplainantRelation(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-700"
                >
                  <option value="">-- Seleccionar Relación --</option>
                  <option value="Mismo Paciente">Mismo Paciente</option>
                  <option value="Familiar Directo">Familiar Directo (Padre, Cónyuge, Hijo/a)</option>
                  <option value="Representante Legal">Representante Legal / Abogado</option>
                  <option value="Testigo / Tercero">Testigo / Tercero</option>
                  <option value="Personal del Hospital">Personal del Hospital (Médico, Enfermero/a)</option>
                  <option value="Otro">Otro</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Section 3: Classification according to Organigrama */}
        {!isSisBacklog ? (
          <div className="space-y-4">
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wider border-b border-slate-100 pb-1 flex items-center">
              <Tag size={16} className="mr-1.5 text-blue-600" />
              Clasificación y Área Responsable (Organigrama)
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Division Selector */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-655">1. División Responsable <span className="text-rose-500">*</span></label>
                <select 
                  value={selectedDivision}
                  onChange={(e) => handleDivisionChange(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-700"
                >
                  <option value="">-- Seleccionar División --</option>
                  {divisionOptions.map(div => (
                    <option key={div.id} value={div.id}>{div.name}</option>
                  ))}
                </select>
              </div>

              {/* Department Selector */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-655">
                  2. Departamento {departmentOptions.length === 0 && <span className="text-slate-400">(No aplica)</span>}
                </label>
                <select 
                  disabled={departmentOptions.length === 0}
                  value={selectedDepartment}
                  onChange={(e) => handleDepartmentChange(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-700"
                >
                  <option value="">-- {departmentOptions.length > 0 ? "Seleccionar Departamento" : "Ninguno disponible"} --</option>
                  {departmentOptions.map(dept => (
                    <option key={dept.id} value={dept.id}>{dept.name}</option>
                  ))}
                </select>
              </div>

              {/* Specific Unit Selector */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-655">
                  3. Unidad / Servicio Específico {unitOptions.length === 0 && <span className="text-slate-400">(Opcional / No aplica)</span>}
                </label>
                <select 
                  disabled={unitOptions.length === 0}
                  value={selectedUnit}
                  onChange={(e) => setSelectedUnit(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-700"
                >
                  <option value="">-- {unitOptions.length > 0 ? "Seleccionar Unidad" : "Ninguna disponible"} --</option>
                  {unitOptions.map(unit => (
                    <option key={unit.id} value={unit.id}>{unit.name}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4 p-4 bg-slate-50 border border-slate-200 rounded-xl">
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wider flex items-center">
              <FileSearch size={16} className="mr-1.5 text-indigo-600" />
              Instrucciones de Auditoría SIS
            </h4>
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-655">Notas de Triaje / Búsqueda en el SIS</label>
              <textarea 
                rows={2}
                value={sisNotes}
                onChange={(e) => setSisNotes(e.target.value)}
                placeholder="Escriba aquí los indicios para la reclasificación posterior (ej. Paciente atendido el 24/06 por médico de pelo canoso en consulta de la tarde)..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              ></textarea>
              <p className="text-[11px] text-slate-500 italic">
                * El sistema guardará esta queja bajo la categoría general "SIN CLASIFICAR / SIS" para evitar interrumpir el registro express.
              </p>
            </div>
          </div>
        )}

        {/* Section 4: Timestamps & Deadlines */}
        <div className="space-y-4">
          <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wider border-b border-slate-100 pb-1 flex items-center">
            <Calendar size={16} className="mr-1.5 text-blue-600" />
            Plazos y Control de Tiempo
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-655">Fecha de Recepción de la Queja</label>
              <input 
                type="date"
                required
                value={receptionDate}
                onChange={(e) => setReceptionDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-700"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-655 flex items-center">
                Fecha Límite de Respuesta (Plazo Máximo)
                <span className="ml-1 text-slate-400 group relative cursor-pointer">
                  <HelpCircle size={14} />
                  <span className="hidden group-hover:block absolute bg-slate-900 text-white text-[10px] p-2 rounded-xl w-48 -top-12 -left-20 z-20 font-bold">
                    Se calcula automáticamente según la prioridad seleccionada, pero puede ajustarse manualmente.
                  </span>
                </span>
              </label>
              <input 
                type="date"
                required
                value={deadlineDate}
                onChange={(e) => setDeadlineDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-700"
              />
            </div>
          </div>
        </div>

        {/* Error Alert */}
        {formError && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3.5 rounded-xl text-xs flex items-center space-x-2.5 animate-in fade-in duration-150">
            <span className="p-1.5 bg-rose-100 text-rose-600 rounded-lg shrink-0">
              <AlertTriangle size={14} />
            </span>
            <span className="font-semibold">{formError}</span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="pt-4 flex items-center justify-end space-x-3 border-t border-slate-100">
          {onCancel && (
            <button 
              type="button"
              onClick={onCancel}
              className="px-4 py-2 text-sm font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition duration-150 cursor-pointer"
            >
              Cancelar
            </button>
          )}
          <button 
            type="submit"
            className="px-5 py-2.5 text-sm font-bold text-white bg-blue-700 hover:bg-blue-800 rounded-lg shadow-sm transition duration-150 cursor-pointer"
          >
            {initialComplaint ? "Actualizar Registro" : "Guardar Queja"}
          </button>
        </div>

      </form>
    </div>
  );
}
