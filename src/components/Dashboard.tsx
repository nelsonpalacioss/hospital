import React from "react";
import { Complaint, Status, Priority } from "../types";
import { TODAY, getComplaintAlertState, formatFriendlyDate, getDaysDifference } from "../utils/dateUtils";
import { getAreaFullName } from "../data/organigrama";
import { 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  FileText, 
  ArrowRight, 
  User, 
  ShieldAlert,
  Archive,
  AlertCircle,
  Sparkles
} from "lucide-react";
import { motion } from "motion/react";

interface DashboardProps {
  complaints: Complaint[];
  onSelectComplaint: (id: string) => void;
  onNavigateToTab: (tab: string) => void;
}

export default function Dashboard({ complaints, onSelectComplaint, onNavigateToTab }: DashboardProps) {
  // Compute metrics
  const totalCount = complaints.length;
  
  const activeCount = complaints.filter(
    c => c.status === Status.PENDING || c.status === Status.IN_PROGRESS || c.status === Status.ESCALATED
  ).length;
  
  const resolvedCount = complaints.filter(
    c => c.status === Status.RESOLVED
  ).length;

  const dismissedCount = complaints.filter(
    c => c.status === Status.DISMISSED
  ).length;

  const sisCount = complaints.filter(c => c.isSisBacklog).length;

  // Alerts: Active (unresolved) and either overdue or due soon
  const overdueComplaints = complaints.filter(
    c => (c.status !== Status.RESOLVED && c.status !== Status.DISMISSED) && getComplaintAlertState(c) === "OVERDUE"
  );

  const dueSoonComplaints = complaints.filter(
    c => (c.status !== Status.RESOLVED && c.status !== Status.DISMISSED) && getComplaintAlertState(c) === "DUE_SOON"
  );

  const totalAlerts = overdueComplaints.length + dueSoonComplaints.length;

  // Recent complaints
  const recentComplaints = [...complaints]
    .sort((a, b) => b.receptionDate.localeCompare(a.receptionDate))
    .slice(0, 5);

  const resolutionRate = totalCount > 0 ? Math.round((resolvedCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-blue-900 via-slate-900 to-slate-900 text-white p-6 rounded-2xl shadow-md border border-slate-800 relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 opacity-5 flex items-center justify-center pointer-events-none mr-8">
          <ShieldAlert size={180} />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <p className="text-blue-400 text-xs font-bold tracking-wider uppercase">Portal de Calidad y Atención al Derechohabiente</p>
            <h2 className="text-2xl font-bold tracking-tight md:text-3xl font-sans">
              Sistema de Seguimiento de Quejas - Hospital Nacional Zacamil
            </h2>
            <p className="text-slate-300 text-sm max-w-2xl">
              Monitoree tiempos de respuesta, escalamiento jerárquico del organigrama institucional y resuelva inconformidades para garantizar la excelencia en el servicio de salud.
            </p>
          </div>
          <button
            onClick={() => onNavigateToTab("ai_inbox")}
            className="shrink-0 px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold rounded-xl transition duration-150 flex items-center justify-center space-x-2 shadow-md cursor-pointer self-start md:self-center"
          >
            <Sparkles size={14} className="text-yellow-300 animate-pulse" />
            <span>Usar Bandeja de Entrada AI ⚡</span>
          </button>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Total Card */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center space-x-4">
          <div className="p-3 rounded-lg bg-blue-50 text-blue-700">
            <FileText size={24} />
          </div>
          <div>
            <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Total Quejas</p>
            <h3 className="text-2xl font-bold font-mono text-slate-800 mt-1">{totalCount}</h3>
          </div>
        </div>

        {/* Active/Pending Card */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center space-x-4">
          <div className="p-3 rounded-lg bg-amber-50 text-amber-600">
            <Clock size={24} />
          </div>
          <div>
            <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Activas / En Proceso</p>
            <h3 className="text-2xl font-bold font-mono text-slate-800 mt-1">{activeCount}</h3>
          </div>
        </div>

        {/* Resolved Card */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center space-x-4">
          <div className="p-3 rounded-lg bg-emerald-50 text-emerald-600">
            <CheckCircle2 size={24} />
          </div>
          <div>
            <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Resueltas</p>
            <h3 className="text-2xl font-bold font-mono text-slate-800 mt-1">{resolvedCount}</h3>
          </div>
        </div>

        {/* Overdue/Alerts Card */}
        <div className={`p-5 rounded-xl border shadow-sm flex items-center space-x-4 transition-colors ${
          overdueComplaints.length > 0 
            ? "bg-rose-50 border-rose-200 text-rose-950" 
            : "bg-white border-slate-200"
        }`}>
          <div className={`p-3 rounded-lg ${overdueComplaints.length > 0 ? "bg-rose-100 text-rose-700" : "bg-slate-100 text-slate-400"}`}>
            <AlertTriangle size={24} />
          </div>
          <div>
            <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Plazos Vencidos</p>
            <h3 className={`text-2xl font-bold font-mono mt-1 ${overdueComplaints.length > 0 ? "text-rose-700 font-extrabold" : "text-slate-800"}`}>
              {overdueComplaints.length}
            </h3>
          </div>
        </div>

        {/* SIS Uncategorized Card */}
        <div className={`p-5 rounded-xl border shadow-sm flex items-center space-x-4 transition-colors ${
          sisCount > 0 
            ? "bg-indigo-50 border-indigo-100 text-indigo-950" 
            : "bg-white border-slate-200"
        }`}>
          <div className={`p-3 rounded-lg ${sisCount > 0 ? "bg-indigo-100 text-indigo-600" : "bg-slate-100 text-slate-400"}`}>
            <Archive size={24} />
          </div>
          <div>
            <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Bandeja SIS</p>
            <h3 className="text-2xl font-bold font-mono text-slate-800 mt-1">{sisCount}</h3>
          </div>
        </div>
      </div>      {/* Main Grid: Alerts Center & Recent Complaints */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Alerts panel */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <AlertCircle className="text-rose-600" size={20} />
                <h3 className="text-md font-bold text-slate-850">Centro de Alertas de Plazo</h3>
              </div>
              <span className="px-2.5 py-1 text-xs font-bold font-mono rounded-full bg-rose-100 text-rose-800">
                {totalAlerts} alertas activas
              </span>
            </div>

            <div className="pt-4 space-y-3 max-h-[380px] overflow-y-auto pr-1">
              {totalAlerts === 0 ? (
                <div className="text-center py-8 text-slate-400 space-y-2">
                  <CheckCircle2 className="mx-auto text-emerald-500" size={32} />
                  <p className="text-sm font-medium">¡Sin alertas pendientes!</p>
                  <p className="text-xs">Todas las quejas están dentro del plazo establecido.</p>
                </div>
              ) : (
                <>
                  {overdueComplaints.map(c => (
                    <div 
                      key={c.id}
                      onClick={() => onSelectComplaint(c.id)}
                      className="p-3 bg-rose-50/70 hover:bg-rose-50 border border-rose-100 rounded-lg cursor-pointer transition duration-150 flex items-start space-x-3 group"
                    >
                      <span className="mt-0.5 px-2 py-0.5 text-[10px] font-bold font-mono rounded bg-rose-600 text-white uppercase shrink-0">
                        VENCIDA
                      </span>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-xs font-semibold text-slate-900 truncate group-hover:text-rose-700">
                          {c.title}
                        </h4>
                        <p className="text-[11px] text-slate-500 truncate">
                          {getAreaFullName(c.divisionId, c.departmentId, c.unitId)}
                        </p>
                        <div className="text-[10px] text-slate-500 flex flex-wrap items-center gap-x-1.5 mt-0.5">
                          <span>👤 Pct: <span className="font-semibold text-slate-700">{c.patientName || "Anónimo"}</span></span>
                          <span className="text-slate-300">|</span>
                          <span>✍️ Den: <span className="font-semibold text-slate-700">{c.complainantName || "Mismo"}</span></span>
                        </div>
                        <p className="text-[10px] font-mono text-rose-600 mt-1">
                          Venció el: {formatFriendlyDate(c.deadlineDate)} ({Math.abs(getDaysDifference(TODAY, c.deadlineDate))} días de atraso)
                        </p>
                      </div>
                      <ArrowRight size={14} className="text-rose-400 group-hover:translate-x-1 transition-transform self-center shrink-0" />
                    </div>
                  ))}

                  {dueSoonComplaints.map(c => (
                    <div 
                      key={c.id}
                      onClick={() => onSelectComplaint(c.id)}
                      className="p-3 bg-amber-50/70 hover:bg-amber-50 border border-amber-100 rounded-lg cursor-pointer transition duration-150 flex items-start space-x-3 group"
                    >
                      <span className="mt-0.5 px-2 py-0.5 text-[10px] font-bold font-mono rounded bg-amber-600 text-white uppercase shrink-0">
                        POR VENCER
                      </span>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-xs font-semibold text-slate-900 truncate group-hover:text-amber-700">
                          {c.title}
                        </h4>
                        <p className="text-[11px] text-slate-500 truncate">
                          {getAreaFullName(c.divisionId, c.departmentId, c.unitId)}
                        </p>
                        <div className="text-[10px] text-slate-500 flex flex-wrap items-center gap-x-1.5 mt-0.5">
                          <span>👤 Pct: <span className="font-semibold text-slate-700">{c.patientName || "Anónimo"}</span></span>
                          <span className="text-slate-300">|</span>
                          <span>✍️ Den: <span className="font-semibold text-slate-700">{c.complainantName || "Mismo"}</span></span>
                        </div>
                        <p className="text-[10px] font-mono text-amber-600 mt-1">
                          Vence mañana o hoy ({formatFriendlyDate(c.deadlineDate)})
                        </p>
                      </div>
                      <ArrowRight size={14} className="text-amber-400 group-hover:translate-x-1 transition-transform self-center shrink-0" />
                    </div>
                  ))}
                </>
              )}
            </div>
          </div>

          {/* Quick Stats Summary Card */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm text-slate-800 space-y-4">
            <h4 className="text-sm font-bold text-slate-700 border-b border-slate-100 pb-2">Resumen de Eficiencia</h4>
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500">Tasa de Resolución</span>
              <span className="text-sm font-bold font-mono text-emerald-600">{resolutionRate}%</span>
            </div>
            <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
              <div 
                className="bg-emerald-500 h-2.5 rounded-full" 
                style={{ width: `${resolutionRate}%` }}
              ></div>
            </div>
            
            <div className="grid grid-cols-2 gap-4 pt-2 text-xs">
              <div className="p-3 bg-slate-50 rounded-lg text-center border border-slate-100">
                <span className="block text-[10px] text-slate-400 uppercase font-bold">Resueltas</span>
                <span className="text-lg font-bold text-emerald-700 font-mono">{resolvedCount}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg text-center border border-slate-100">
                <span className="block text-[10px] text-slate-400 uppercase font-bold">No Procede</span>
                <span className="text-lg font-bold text-slate-500 font-mono">{dismissedCount}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Recent Complaints logged */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-md font-bold text-slate-800">Últimas Quejas Ingresadas</h3>
              <button 
                onClick={() => onNavigateToTab("list")}
                className="text-xs text-blue-700 hover:text-blue-800 font-bold flex items-center space-x-1 hover:underline"
              >
                <span>Ver todas</span>
                <ArrowRight size={14} />
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {recentComplaints.map((c) => {
                const alertState = getComplaintAlertState(c);
                const isOverdue = alertState === "OVERDUE" && c.status !== Status.RESOLVED && c.status !== Status.DISMISSED;
                
                return (
                  <div 
                    key={c.id} 
                    onClick={() => onSelectComplaint(c.id)}
                    className="py-3.5 first:pt-2 last:pb-2 hover:bg-slate-50 cursor-pointer transition duration-150 rounded-lg px-2 flex items-start justify-between group"
                  >
                    <div className="space-y-1.5 min-w-0 pr-4">
                      <div className="flex items-center space-x-2">
                        <span className="text-[11px] font-mono font-bold text-slate-400 group-hover:text-blue-700">
                          {c.id}
                        </span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          c.priority === Priority.CRITICAL ? "bg-rose-100 text-rose-800" :
                          c.priority === Priority.HIGH ? "bg-orange-100 text-orange-800" :
                          c.priority === Priority.MEDIUM ? "bg-amber-100 text-amber-800" :
                          "bg-blue-100 text-blue-800"
                        }`}>
                          {c.priority}
                        </span>
                        {c.isSisBacklog && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-100 text-indigo-800">
                            Pendiente SIS
                          </span>
                        )}
                      </div>
                      
                      <h4 className="text-sm font-semibold text-slate-800 truncate group-hover:text-blue-700">
                        {c.title}
                      </h4>
                      
                      <p className="text-xs text-slate-500 truncate">
                        {getAreaFullName(c.divisionId, c.departmentId, c.unitId)}
                      </p>
                      
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
                        <span className="flex items-center">
                          <User size={12} className="mr-1 text-slate-400" />
                          Paciente: <span className="font-medium text-slate-600 ml-0.5">{c.patientName || "Anónimo"}</span>
                        </span>
                        <span className="flex items-center">
                          <span className="mr-1">✍️</span>
                          Denunciante: <span className="font-medium text-slate-600 ml-0.5">{c.complainantName || "Mismo Paciente"}</span>
                        </span>
                        <span>
                          Ingreso: {formatFriendlyDate(c.receptionDate)}
                        </span>
                      </div>
                    </div>

                    <div className="text-right shrink-0 flex flex-col items-end space-y-2">
                      <span className={`px-2 py-1 rounded-full text-[11px] font-semibold ${
                        c.status === Status.RESOLVED ? "bg-emerald-100 text-emerald-800" :
                        c.status === Status.DISMISSED ? "bg-slate-150 text-slate-700" :
                        c.status === Status.ESCALATED ? "bg-rose-100 text-rose-800 border border-rose-200" :
                        c.status === Status.IN_PROGRESS ? "bg-blue-100 text-blue-800" :
                        "bg-yellow-100 text-yellow-800"
                      }`}>
                        {c.status}
                      </span>
                      
                      {isOverdue && (
                        <span className="text-[10px] text-rose-600 font-bold font-mono">
                          ¡VENCIDA!
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
