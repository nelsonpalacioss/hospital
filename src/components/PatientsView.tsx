import React, { useMemo, useState } from "react";
import { Complaint, Status } from "../types";
import { getAreaFullName } from "../data/organigrama";
import { formatFriendlyDate } from "../utils/dateUtils";
import { 
  User, 
  Search, 
  FileText, 
  Printer, 
  Calendar, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  UserCheck, 
  ChevronRight, 
  ArrowLeft,
  FileSpreadsheet,
  Paperclip
} from "lucide-react";

interface PatientsViewProps {
  complaints: Complaint[];
  onSelectComplaint: (id: string | null) => void;
}

interface PatientRecord {
  name: string;
  contact: string;
  complaints: Complaint[];
  totalCount: number;
  activeCount: number;
  resolvedCount: number;
}

export default function PatientsView({ complaints, onSelectComplaint }: PatientsViewProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPatientName, setSelectedPatientName] = useState<string | null>(null);

  // Consolidated non-duplicate Patient Records
  const patientRecords = useMemo(() => {
    const recordsMap: { [key: string]: PatientRecord } = {};

    complaints.forEach(c => {
      // Normalize patient name (trim, uppercase)
      const rawName = c.patientName?.trim() || "";
      const isAnonymous = !rawName || rawName.toLowerCase() === "anónimo" || rawName.toLowerCase() === "anonimo";
      const displayName = isAnonymous ? "Anónimo" : rawName;
      const key = displayName.toLowerCase();

      // If it's anonymous, we treat each anonymous complaint as its own record,
      // or we group them under a single "Anónimo" but it's better to show them clearly.
      // Let's group named patients to avoid duplication, and keep Anonymous entries separated or grouped as 'Anónimos'.
      if (isAnonymous) {
        // To prevent merging different anonymous users, we can skip grouping them as a single patient,
        // or we can allow a single 'Anónimo' grouping with a clear notice.
        // Let's create a single 'Anónimo (Casos Varios)' entry or list them as anonymous,
        // but for strict non-duplication of named patient data, we group by named patient.
      }

      const contact = c.patientContact?.trim() || "No proporcionado";

      if (!recordsMap[key]) {
        recordsMap[key] = {
          name: displayName,
          contact: contact,
          complaints: [],
          totalCount: 0,
          activeCount: 0,
          resolvedCount: 0,
        };
      }

      // Update contact if we find a non-empty one
      if (contact !== "No proporcionado" && recordsMap[key].contact === "No proporcionado") {
        recordsMap[key].contact = contact;
      }

      recordsMap[key].complaints.push(c);
      recordsMap[key].totalCount += 1;
      if (c.status === Status.RESOLVED || c.status === Status.DISMISSED) {
        recordsMap[key].resolvedCount += 1;
      } else {
        recordsMap[key].activeCount += 1;
      }
    });

    // Convert map to array and sort by number of complaints (highest first)
    return Object.values(recordsMap).sort((a, b) => {
      if (a.name === "Anónimo") return 1;
      if (b.name === "Anónimo") return -1;
      return b.totalCount - a.totalCount;
    });
  }, [complaints]);

  // Filtered patient list
  const filteredRecords = useMemo(() => {
    return patientRecords.filter(p => 
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.contact.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [patientRecords, searchTerm]);

  // Get currently selected patient record
  const selectedRecord = useMemo(() => {
    if (!selectedPatientName) return null;
    return patientRecords.find(p => p.name.toLowerCase() === selectedPatientName.toLowerCase()) || null;
  }, [patientRecords, selectedPatientName]);

  // Quick stats
  const stats = useMemo(() => {
    const namedPatients = patientRecords.filter(p => p.name !== "Anónimo");
    const multipleComplaints = namedPatients.filter(p => p.totalCount > 1).length;
    return {
      totalPatients: namedPatients.length,
      multipleComplaints,
      anonymousCount: complaints.filter(c => !c.patientName || c.patientName.toLowerCase() === "anónimo").length
    };
  }, [patientRecords, complaints]);

  const handlePrintPatientReport = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1 text-slate-800">
          <div className="flex items-center space-x-2 text-blue-700">
            <UserCheck size={20} />
            <h3 className="font-bold text-lg font-sans">Expedientes Clínicos de Inconformidades</h3>
          </div>
          <p className="text-xs text-slate-500">
            Consolidación y auditoría de inconformidades por paciente en el **Hospital Nacional Zacamil**. Se agrupan historiales para evitar duplicación de información y simplificar reportes.
          </p>
        </div>
        
        {selectedRecord && (
          <button 
            onClick={handlePrintPatientReport}
            className="px-4 py-2 text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg shadow-sm flex items-center space-x-1.5 transition cursor-pointer print:hidden"
          >
            <Printer size={14} />
            <span>Imprimir Historial de Paciente</span>
          </button>
        )}
      </div>

      {/* KPI stats */}
      {!selectedRecord && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center space-x-4">
            <div className="p-3.5 rounded-xl bg-blue-50 text-blue-600">
              <UserCheck size={24} />
            </div>
            <div>
              <p className="text-slate-400 text-xs font-bold uppercase">Pacientes Registrados</p>
              <h4 className="text-2xl font-bold font-mono text-blue-800">{stats.totalPatients}</h4>
              <p className="text-[10px] text-slate-400 mt-1">Con datos identificativos únicos</p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center space-x-4">
            <div className="p-3.5 rounded-xl bg-rose-50 text-rose-600">
              <Clock size={24} />
            </div>
            <div>
              <p className="text-slate-400 text-xs font-bold uppercase">Casos de Reincidencia</p>
              <h4 className="text-2xl font-bold font-mono text-rose-800">{stats.multipleComplaints}</h4>
              <p className="text-[10px] text-slate-400 mt-1">Pacientes con más de 1 queja registrada</p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center space-x-4">
            <div className="p-3.5 rounded-xl bg-slate-50 text-slate-600">
              <User size={24} className="opacity-60" />
            </div>
            <div>
              <p className="text-slate-400 text-xs font-bold uppercase">Quejas Anónimas</p>
              <h4 className="text-2xl font-bold font-mono text-slate-800">{stats.anonymousCount}</h4>
              <p className="text-[10px] text-slate-400 mt-1">Registradas sin nombre para auditoría de campo</p>
            </div>
          </div>
        </div>
      )}

      {/* Main Grid View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Side: Patients Directory List */}
        <div className={`bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4 ${selectedRecord ? "lg:col-span-5" : "lg:col-span-12"} print:hidden`}>
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h4 className="text-sm font-bold text-slate-750 uppercase tracking-wider">
              Directorio Único de Afectados ({filteredRecords.length})
            </h4>
          </div>

          {/* Search box */}
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
              <Search size={16} />
            </span>
            <input 
              type="text"
              placeholder="Buscar paciente por nombre o contacto..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-700 bg-slate-50/50"
            />
          </div>

          {/* Patients List */}
          <div className="space-y-2 max-h-[450px] overflow-y-auto pr-1">
            {filteredRecords.length === 0 ? (
              <p className="text-xs text-center text-slate-400 py-8">Ningún paciente coincide con los filtros.</p>
            ) : (
              filteredRecords.map(patient => {
                const isSelected = selectedPatientName?.toLowerCase() === patient.name.toLowerCase();
                return (
                  <div 
                    key={patient.name}
                    onClick={() => setSelectedPatientName(patient.name)}
                    className={`p-3 rounded-xl border text-xs cursor-pointer transition flex items-center justify-between ${
                      isSelected 
                        ? "bg-blue-50 border-blue-200 text-blue-900" 
                        : "bg-slate-50/50 border-slate-200 hover:bg-slate-100 text-slate-800"
                    }`}
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <div className={`p-2 rounded-lg ${isSelected ? "bg-blue-600 text-white" : "bg-white text-slate-500 border border-slate-200"} shrink-0`}>
                        <User size={16} />
                      </div>
                      <div className="truncate">
                        <p className="font-bold truncate text-slate-900">{patient.name}</p>
                        <p className="text-[10px] text-slate-400 truncate">{patient.contact}</p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 shrink-0">
                      <span className={`px-2 py-0.5 text-[10px] font-bold font-mono rounded-full ${
                        patient.activeCount > 0 ? "bg-rose-100 text-rose-800" : "bg-emerald-100 text-emerald-800"
                      }`}>
                        {patient.totalCount} {patient.totalCount === 1 ? "queja" : "quejas"}
                      </span>
                      <ChevronRight size={14} className="text-slate-400" />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Side: Selected Patient Consolidated Report */}
        {selectedRecord ? (
          <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-6 print:border-0 print:shadow-none print:p-0">
            {/* Header / Info block */}
            <div className="border-b border-slate-150 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <button 
                  onClick={() => setSelectedPatientName(null)}
                  className="text-blue-600 hover:text-blue-800 font-bold text-xs flex items-center space-x-1 mb-2 print:hidden"
                >
                  <ArrowLeft size={14} />
                  <span>Volver al directorio</span>
                </button>
                <span className="text-[10px] text-blue-700 font-extrabold uppercase tracking-wider block">Expediente Consolidado de Inconformidades</span>
                <h3 className="text-lg font-extrabold text-slate-900 flex items-center space-x-2">
                  <span>{selectedRecord.name}</span>
                </h3>
                <p className="text-xs text-slate-500 font-medium">Contacto registrado: {selectedRecord.contact}</p>
              </div>

              {/* Status block info */}
              <div className="flex items-center space-x-2 print:hidden">
                <div className="text-right">
                  <p className="text-[10px] uppercase font-bold text-slate-400">Total Casos</p>
                  <p className="text-lg font-black font-mono text-slate-800 leading-none">{selectedRecord.totalCount}</p>
                </div>
                <div className="h-8 w-px bg-slate-200" />
                <div className="text-right">
                  <p className="text-[10px] uppercase font-bold text-slate-400">Resueltos</p>
                  <p className="text-lg font-black font-mono text-emerald-700 leading-none">{selectedRecord.resolvedCount}</p>
                </div>
                <div className="h-8 w-px bg-slate-200" />
                <div className="text-right">
                  <p className="text-[10px] uppercase font-bold text-slate-400">Activos</p>
                  <p className="text-lg font-black font-mono text-rose-700 leading-none">{selectedRecord.activeCount}</p>
                </div>
              </div>
            </div>

            {/* Official Zacamil Certification Watermark Box */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1.5 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-blue-100/20 rounded-full blur-xl pointer-events-none -mr-16 -mt-16"></div>
              <p className="font-bold text-slate-800 flex items-center">
                <FileText size={14} className="mr-1.5 text-blue-600" />
                Hospital Nacional Zacamil - Reporte de Inconformidades
              </p>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Este reporte unificado recopila de manera segura el histórico de quejas y solicitudes tramitadas por el paciente. No hay duplicados en el padrón de afectados; todas sus gestiones están vinculadas bajo su expediente oficial para facilitar el seguimiento de plazos de respuesta.
              </p>
            </div>

            {/* Complaints Timeline History */}
            <div className="space-y-4">
              <h4 className="text-xs font-extrabold text-slate-500 uppercase tracking-widest flex items-center">
                <Calendar size={14} className="mr-1.5 text-slate-400" />
                Historial Cronológico de Inconformidades
              </h4>

              <div className="space-y-4 relative pl-4 border-l-2 border-slate-200 py-1">
                {selectedRecord.complaints.map((c, idx) => {
                  const isResolved = c.status === Status.RESOLVED;
                  return (
                    <div key={c.id} className="relative group">
                      {/* Timeline Dot */}
                      <div className={`absolute -left-[21px] mt-1.5 w-2.5 h-2.5 rounded-full border-2 bg-white ${
                        isResolved ? "border-emerald-500" : "border-rose-500 animate-pulse"
                      }`} />

                      {/* Complaint Timeline Card */}
                      <div className="bg-slate-50/70 hover:bg-slate-50 p-4 rounded-xl border border-slate-200/80 transition space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center space-x-2">
                            <span 
                              onClick={() => {
                                onSelectComplaint(c.id);
                              }}
                              className="font-mono font-bold text-xs text-blue-700 hover:underline cursor-pointer"
                              title="Haga clic para ver detalles en la bandeja"
                            >
                              {c.id}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono font-medium">Recibido: {formatFriendlyDate(c.receptionDate)}</span>
                          </div>
                          
                          <div className="flex items-center space-x-1.5">
                            <span className={`px-2 py-0.5 text-[9px] font-black rounded-md ${
                              c.status === Status.RESOLVED ? "bg-emerald-100 text-emerald-800" :
                              c.status === Status.ESCALATED ? "bg-rose-100 text-rose-800" :
                              "bg-slate-200 text-slate-700"
                            }`}>
                              {c.status}
                            </span>
                            <span className="px-1.5 py-0.5 text-[9px] font-bold rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                              Plazo: {c.priority}
                            </span>
                          </div>
                        </div>

                        <h5 className="font-bold text-xs text-slate-900">{c.title}</h5>
                        <p className="text-[11px] text-slate-500 leading-relaxed">{c.description}</p>
                        <div className="flex flex-wrap gap-1.5 mt-1">
                          <p className="text-[10px] text-slate-400 font-bold bg-white px-2 py-1 rounded-md border border-slate-150 inline-block">
                            Área: {getAreaFullName(c.divisionId, c.departmentId, c.unitId)}
                          </p>
                          {c.complainantName && c.complainantName.toLowerCase() !== c.patientName?.toLowerCase() && (
                            <p className="text-[10px] text-blue-800 font-bold bg-blue-50/50 px-2 py-1 rounded-md border border-blue-100 inline-block">
                              Interpuesta por: {c.complainantName} ({c.complainantRelation || "Otro"})
                            </p>
                          )}
                        </div>

                        {/* Ficha Extendida del Denunciante */}
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 bg-blue-50/30 p-2.5 rounded-xl border border-blue-100/40 text-[10.5px]">
                          <div>
                            <span className="text-[8px] text-blue-800 uppercase font-extrabold tracking-wider block">Denunciante / Remitente</span>
                            <span className="font-bold text-slate-800 truncate block" title={c.complainantName || "Mismo Paciente"}>
                              ✍️ {c.complainantName || "Mismo Paciente"}
                            </span>
                          </div>
                          <div>
                            <span className="text-[8px] text-blue-800 uppercase font-extrabold tracking-wider block">Relación</span>
                            <span className="font-semibold text-blue-950 truncate block" title={c.complainantRelation || "Mismo Paciente"}>
                              👥 {c.complainantRelation || "Mismo Paciente"}
                            </span>
                          </div>
                          <div>
                            <span className="text-[8px] text-blue-800 uppercase font-extrabold tracking-wider block">DUI del Denunciante</span>
                            <span className="font-mono text-slate-700 font-bold truncate block" title={c.complainantDui || "No especificado"}>
                              🪪 {c.complainantDui || "No especificado"}
                            </span>
                          </div>
                          <div>
                            <span className="text-[8px] text-blue-800 uppercase font-extrabold tracking-wider block">Contacto del Denunciante</span>
                            <span className="text-slate-700 font-medium truncate block" title={c.complainantContact || "No especificado"}>
                              📞 {c.complainantContact || "No especificado"}
                            </span>
                          </div>
                        </div>

                        {/* List of Attachments */}
                        {(() => {
                          const complaintAttachments = [
                            ...(c.attachment ? [{ ...c.attachment, source: "Inicial" }] : []),
                            ...(c.followUpNotes
                              ?.filter(n => n.attachment)
                              ?.map(n => ({ ...n.attachment!, source: `Nota de ${n.author}` })) || [])
                          ];
                          if (complaintAttachments.length === 0) return null;
                          return (
                            <div className="mt-2.5 pt-2 border-t border-slate-200/50 space-y-1">
                              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center">
                                <Paperclip size={11} className="mr-1 text-slate-400" />
                                Archivos Adjuntos ({complaintAttachments.length}):
                              </p>
                              <div className="flex flex-wrap gap-1.5 pt-0.5">
                                {complaintAttachments.map((att, attIdx) => (
                                  <a
                                    key={attIdx}
                                    href={att.base64 || "#"}
                                    download={att.name}
                                    title={`Descargar ${att.name} (Origen: ${att.source})`}
                                    className="inline-flex items-center space-x-1 px-2 py-0.5 bg-blue-50 hover:bg-blue-100 text-blue-800 rounded border border-blue-150 text-[10px] font-bold transition shrink-0 cursor-pointer select-none"
                                    onClick={(e) => {
                                      if (!att.base64) {
                                        e.preventDefault();
                                        alert("Este archivo no contiene datos legibles.");
                                      }
                                    }}
                                  >
                                    <FileText size={9} className="text-blue-500 shrink-0" />
                                    <span className="truncate max-w-[140px]">{att.name}</span>
                                    <span className="text-[8px] text-slate-400 font-normal">({att.source})</span>
                                  </a>
                                ))}
                              </div>
                            </div>
                          );
                        })()}

                        {/* If resolved, show solution details */}
                        {isResolved && c.resolutionDetails && (
                          <div className="mt-2 pt-2 border-t border-emerald-100/60 bg-emerald-50/20 p-2.5 rounded-lg border border-dashed border-emerald-100 text-[11px] text-slate-700 space-y-1">
                            <p className="font-bold text-emerald-800 flex items-center">
                              <CheckCircle2 size={12} className="mr-1 text-emerald-600" />
                              Solución Brindada:
                            </p>
                            <p className="italic text-slate-600">{c.resolutionDetails}</p>
                            <p className="text-[9px] text-slate-400 font-bold font-mono">Resuelto el: {formatFriendlyDate(c.resolutionDate!)}</p>
                          </div>
                        )}
                        
                        {!isResolved && (
                          <div className="mt-1 flex items-center space-x-1.5 text-[10px] text-rose-600 font-bold">
                            <AlertCircle size={12} />
                            <span>Caso Abierto - Límite de Respuesta: {formatFriendlyDate(c.deadlineDate)}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Print Footer Details */}
            <div className="hidden print:block pt-8 border-t border-dashed border-slate-300 text-[10px] text-slate-400 space-y-1">
              <p>Hospital Nacional Zacamil - Oficina de Control de Calidad y Relaciones Públicas.</p>
              <p>Reporte Oficial del Sistema de Información de Inconformidades y Plazos de Escalación (SIS).</p>
              <p>Fecha de impresión: {formatFriendlyDate(new Date().toISOString().split("T")[0])} / Expediente auditado y libre de duplicaciones.</p>
            </div>
          </div>
        ) : (
          <div className="hidden lg:flex lg:col-span-7 flex-col items-center justify-center p-8 bg-slate-50/50 rounded-xl border border-dashed border-slate-200 text-center space-y-3 min-h-[400px]">
            <div className="p-3 bg-slate-100 text-slate-400 rounded-full">
              <User size={32} />
            </div>
            <div className="space-y-1 max-w-sm">
              <p className="font-bold text-xs text-slate-800">No se ha seleccionado ningún expediente</p>
              <p className="text-[11px] text-slate-500">
                Seleccione un paciente de la lista para ver su expediente cronológico de inconformidades sin duplicaciones, ver el estado de sus trámites y exportar o imprimir su reporte oficial.
              </p>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
