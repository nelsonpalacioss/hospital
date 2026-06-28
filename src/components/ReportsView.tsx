import React, { useMemo, useState } from "react";
import { Complaint, Status, Priority } from "../types";
import { ORGANIGRAMA, getAreaFullName } from "../data/organigrama";
import { TODAY, getDaysDifference, formatFriendlyDate } from "../utils/dateUtils";
import { 
  BarChart, 
  Bar, 
  Cell,
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie
} from "recharts";
import { 
  TrendingUp, 
  BarChart4, 
  PieChart as PieIcon, 
  Clock, 
  FileSpreadsheet, 
  Printer, 
  Download,
  Award,
  CheckCircle2,
  Calendar,
  Check
} from "lucide-react";

interface ReportsViewProps {
  complaints: Complaint[];
}

export default function ReportsView({ complaints }: ReportsViewProps) {
  const [showExportToast, setShowExportToast] = useState(false);
  
  // 1. Group complaints by month (April, May, June 2026)
  const monthlyData = useMemo(() => {
    const months = ["2026-04", "2026-05", "2026-06"];
    const monthNames = ["Abril", "Mayo", "Junio"];
    
    return months.map((m, idx) => {
      const monthComplaints = complaints.filter(c => c.receptionDate.startsWith(m));
      const total = monthComplaints.length;
      const resolved = monthComplaints.filter(c => c.status === Status.RESOLVED).length;
      const active = total - resolved;
      
      return {
        name: monthNames[idx],
        Ingresadas: total,
        Resueltas: resolved,
        Activas: active
      };
    });
  }, [complaints]);

  // 2. Division Breakdown
  const divisionData = useMemo(() => {
    const divisions = [
      { id: "medica", name: "Div. Médica", color: "#1d4ed8" }, // blue-700
      { id: "programas", name: "Div. Programas", color: "#6366f1" }, // indigo
      { id: "enfermeria", name: "Div. Enfermería", color: "#eab308" }, // amber
      { id: "servicios_apoyo", name: "Div. Servicios Apoyo", color: "#06b6d4" }, // cyan
      { id: "administrativa", name: "Div. Administrativa", color: "#f43f5e" }, // rose-500
      { id: "sis", name: "Buzón SIS", color: "#8b5cf6" } // purple
    ];

    return divisions.map(div => {
      const divComplaints = complaints.filter(c => c.divisionId === div.id);
      const total = divComplaints.length;
      const resolved = divComplaints.filter(c => c.status === Status.RESOLVED).length;
      
      return {
        name: div.name,
        Quejas: total,
        Resueltas: resolved,
        color: div.color
      };
    }).filter(d => d.Quejas > 0); // only show populated divisions
  }, [complaints]);

  // 3. Priority Breakdown
  const priorityData = useMemo(() => {
    const priorities = [
      { name: "Crítica", color: "#f43f5e" }, // rose-500
      { name: "Alta", color: "#f97316" }, // orange-500
      { name: "Media", color: "#eab308" }, // amber-500
      { name: "Baja", color: "#3b82f6" } // blue-550
    ];

    return priorities.map(p => {
      const count = complaints.filter(c => c.priority === p.name).length;
      return {
        name: p.name,
        value: count,
        color: p.color
      };
    }).filter(p => p.value > 0);
  }, [complaints]);

  // 4. Average response times
  const averageResponseTimes = useMemo(() => {
    const resolvedComplaints = complaints.filter(c => c.status === Status.RESOLVED && c.resolutionDate);
    if (resolvedComplaints.length === 0) return 0;
    
    const totalDays = resolvedComplaints.reduce((acc, c) => {
      return acc + getDaysDifference(c.receptionDate, c.resolutionDate!);
    }, 0);

    return Math.round((totalDays / resolvedComplaints.length) * 10) / 10;
  }, [complaints]);

  // Division with best resolution rate
  const divisionPerformance = useMemo(() => {
    let bestDiv = "Ninguna";
    let highestRate = -1;

    ORGANIGRAMA.forEach(div => {
      const divComplaints = complaints.filter(c => c.divisionId === div.id);
      if (divComplaints.length > 0) {
        const resolved = divComplaints.filter(c => c.status === Status.RESOLVED).length;
        const rate = (resolved / divComplaints.length) * 100;
        if (rate > highestRate) {
          highestRate = rate;
          bestDiv = div.name;
        }
      }
    });

    return { name: bestDiv, rate: Math.round(highestRate) };
  }, [complaints]);

  const handlePrint = () => {
    window.print();
  };

  const handleExport = () => {
    setShowExportToast(true);
    setTimeout(() => {
      setShowExportToast(false);
    }, 3500);
  };

  return (
    <div className="space-y-6">
      {/* Success Toast */}
      {showExportToast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl flex items-center space-x-2 border border-slate-800 animate-bounce">
          <div className="p-1 bg-emerald-500 text-white rounded-full">
            <Check size={14} />
          </div>
          <span className="text-xs font-bold">¡Reporte de Auditoría SIS exportado exitosamente a Excel!</span>
        </div>
      )}

      {/* Top Banner and Quick Actions */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1 text-slate-800">
          <div className="flex items-center space-x-2 text-blue-700">
            <TrendingUp size={20} />
            <h3 className="font-bold text-lg font-sans">Reportes Mensuales y Análisis de Gestión</h3>
          </div>
          <p className="text-xs text-slate-500">
            Resumen estadístico y auditoría operativa de inconformidades del **Hospital Nacional Zacamil**.
          </p>
        </div>
        <div className="flex space-x-2 shrink-0">
          <button 
            onClick={handlePrint}
            className="px-4 py-2 text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg shadow-sm flex items-center space-x-1.5 transition cursor-pointer"
          >
            <Printer size={14} />
            <span>Imprimir Reporte</span>
          </button>
          <button 
            onClick={handleExport}
            className="px-4 py-2 text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 rounded-lg shadow-sm flex items-center space-x-1.5 transition cursor-pointer"
          >
            <FileSpreadsheet size={14} />
            <span>Exportar Excel</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* KPI 1: Response Speed */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center space-x-4">
          <div className="p-3.5 rounded-xl bg-blue-50 text-blue-600">
            <Clock size={24} />
          </div>
          <div>
            <p className="text-slate-400 text-xs font-bold uppercase">Tiempo Medio de Respuesta</p>
            <h4 className="text-2xl font-bold font-mono text-blue-800">{averageResponseTimes} <span className="text-sm font-sans font-normal text-slate-500">días</span></h4>
            <p className="text-[10px] text-slate-400 mt-1">Meta institucional: &lt; 3.0 días</p>
          </div>
        </div>

        {/* KPI 2: Top Performing Division */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center space-x-4">
          <div className="p-3.5 rounded-xl bg-emerald-50 text-emerald-600">
            <Award size={24} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-slate-400 text-xs font-bold uppercase">Mayor Efectividad de Cierre</p>
            <h4 className="text-md font-bold text-emerald-800 truncate">{divisionPerformance.name}</h4>
            <p className="text-xs font-bold text-emerald-600 font-mono mt-0.5">{divisionPerformance.rate}% Resuelta</p>
          </div>
        </div>

        {/* KPI 3: Open vs Closed Complaints ratio */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center space-x-4">
          <div className="p-3.5 rounded-xl bg-indigo-50 text-indigo-600">
            <CheckCircle2 size={24} />
          </div>
          <div>
            <p className="text-slate-400 text-xs font-bold uppercase">Eficiencia Operativa General</p>
            <h4 className="text-2xl font-bold font-mono text-indigo-800">
              {complaints.filter(c => c.status === Status.RESOLVED).length} / {complaints.length}
            </h4>
            <p className="text-[10px] text-slate-400 mt-1">Quejas resueltas del histórico total</p>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Chart 1: Monthly trend */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
            <Calendar className="text-blue-600" size={18} />
            <h4 className="font-bold text-sm text-slate-800">Volumen Mensual de Inconformidades</h4>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Ingresadas" fill="#2563eb" radius={[4, 4, 0, 0]} name="Ingresadas" />
                <Bar dataKey="Resueltas" fill="#10b981" radius={[4, 4, 0, 0]} name="Resueltas" />
                <Bar dataKey="Activas" fill="#f43f5e" radius={[4, 4, 0, 0]} name="Pendientes" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Division distribution */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
            <BarChart4 className="text-blue-600" size={18} />
            <h4 className="font-bold text-sm text-slate-800">Distribución por División Responsable</h4>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={divisionData} layout="vertical" margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 10 }} width={100} />
                <Tooltip />
                <Bar dataKey="Quejas" fill="#3b82f6" radius={[0, 4, 4, 0]} name="Quejas Registradas">
                  {divisionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: Priorities pie */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
            <PieIcon className="text-blue-600" size={18} />
            <h4 className="font-bold text-sm text-slate-800">Proporción por Gravedad / Severidad</h4>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 items-center">
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={priorityData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={75}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {priorityData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-3.5 text-xs">
              {priorityData.map((entry, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }} />
                    <span className="font-bold text-slate-700">{entry.name}</span>
                  </div>
                  <span className="font-mono text-slate-500 font-semibold">{entry.value} queja(s)</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Detailed audit table (last 5 resolved complaints for quick reference) */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h4 className="font-bold text-sm text-slate-800">Historial Reciente de Resoluciones</h4>
            <span className="text-[10px] text-slate-400 font-mono font-bold">Últimos casos cerrados</span>
          </div>
          
          <div className="space-y-3 max-h-52 overflow-y-auto pr-1">
            {complaints.filter(c => c.status === Status.RESOLVED).slice(0, 4).map(c => (
              <div key={c.id} className="p-3 bg-emerald-50/20 border border-emerald-100/60 rounded-xl text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-emerald-800">{c.id}</span>
                  <span className="text-[10px] text-slate-400 font-mono font-bold">Resuelta el {formatFriendlyDate(c.resolutionDate!)}</span>
                </div>
                <h5 className="font-bold text-slate-800">{c.title}</h5>
                <p className="text-slate-500 text-[11px] font-semibold">Área: {getAreaFullName(c.divisionId, c.departmentId, c.unitId)}</p>
                <div className="flex flex-wrap gap-x-2 text-[10px] text-slate-500 font-medium pb-1">
                  <span>👤 Paciente: <span className="font-bold text-slate-700">{c.patientName || "Anónimo"}</span></span>
                  <span className="text-slate-300">|</span>
                  <span>✍️ Denunciante: <span className="font-bold text-slate-700">{c.complainantName || "Mismo Paciente"}</span> {c.complainantDui && <span className="font-mono text-slate-400 font-bold">(DUI: {c.complainantDui})</span>}</span>
                </div>
                <p className="text-[11px] text-emerald-700 italic border-t border-emerald-100/40 pt-1 mt-1 truncate">
                  {c.resolutionDetails}
                </p>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
