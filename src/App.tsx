import React, { useState, useEffect } from "react";
import { Complaint, Status, Priority } from "./types";
import { MOCK_COMPLAINTS } from "./data/mockComplaints";
import { TODAY, getComplaintAlertState, formatFriendlyDate } from "./utils/dateUtils";
import Dashboard from "./components/Dashboard";
import ComplaintList from "./components/ComplaintList";
import ComplaintForm from "./components/ComplaintForm";
import OrganigramaView from "./components/OrganigramaView";
import ReportsView from "./components/ReportsView";
import PatientsView from "./components/PatientsView";
import AIInboxView from "./components/AIInboxView";
import MatrixImportView from "./components/MatrixImportView";
import ConfirmationModal from "./components/ConfirmationModal";
import { 
  Building2, 
  LayoutDashboard, 
  PlusCircle, 
  ListTodo, 
  Network, 
  BarChart3, 
  Bell, 
  ShieldAlert,
  User,
  UserCheck,
  HeartPulse,
  LogOut,
  Trash2,
  RotateCcw,
  Inbox,
  Sparkles,
  FileSpreadsheet,
  Share2,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  FileUp,
  Download,
  X
} from "lucide-react";

const STORAGE_KEY = "hospital_complaints_db";

export default function App() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [activeTab, setActiveTab] = useState<string>("dashboard");
  const [selectedComplaintId, setSelectedComplaintId] = useState<string | null>(null);
  const [editingComplaint, setEditingComplaint] = useState<Complaint | null>(null);

  // Role and sharing security state
  const [userRole, setUserRole] = useState<'auditor' | 'autoridad'>(() => {
    const params = new URLSearchParams(window.location.search);
    const roleParam = params.get("role") || params.get("mode");
    if (roleParam === "autoridad" || roleParam === "lectura" || roleParam === "read_only") {
      return "autoridad";
    }
    const stored = localStorage.getItem("user_role");
    return (stored === "autoridad" ? "autoridad" : "auditor");
  });

  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [shareToast, setShareToast] = useState<{ show: boolean; message: string; type: "success" | "info" }>({
    show: false,
    message: "",
    type: "success"
  });

  const triggerShareToast = (message: string, type: "success" | "info" = "success") => {
    setShareToast({ show: true, message, type });
    setTimeout(() => {
      setShareToast(prev => ({ ...prev, show: false }));
    }, 4000);
  };

  // Modal configuration for custom confirmations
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

  // Load complaints on mount
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    const databaseCleared = localStorage.getItem("DATABASE_CLEARED") === "true";

    if (stored) {
      try {
        const parsed = JSON.parse(stored) as Complaint[];
        
        // Saneamiento de Base de Datos para Producción:
        // Buscamos si el usuario tiene quejas reales ingresadas por él.
        // Identificamos las de demostración mediante sus títulos exactos para evitar colisiones de IDs.
        const mockTitles = MOCK_COMPLAINTS.map(m => m.title.trim().toLowerCase());
        const customComplaints = parsed.filter(c => !mockTitles.includes(c.title.trim().toLowerCase()));
        
        if (customComplaints.length > 0) {
          // El usuario ha registrado sus propias quejas reales.
          // Limpiamos los 14 registros simulados y conservamos únicamente sus datos reales de producción.
          saveComplaints(customComplaints);
          localStorage.setItem("DATABASE_CLEARED", "true");
        } else if (databaseCleared) {
          // Si el usuario vació explícitamente la base de datos, respetamos la lista vacía.
          setComplaints([]);
        } else {
          // Primera carga o sin quejas reales: mostramos los datos de demostración
          setComplaints(parsed);
        }
      } catch (e) {
        console.error("Error parsing stored complaints", e);
        setComplaints(databaseCleared ? [] : MOCK_COMPLAINTS);
      }
    } else {
      if (databaseCleared) {
        setComplaints([]);
        localStorage.setItem(STORAGE_KEY, JSON.stringify([]));
      } else {
        // Inicialización en primera visita: cargamos los ejemplos de demostración
        setComplaints(MOCK_COMPLAINTS);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(MOCK_COMPLAINTS));
      }
    }
  }, []);

  // Safeguard: Redirect authority role from write-only tabs
  useEffect(() => {
    if (userRole === "autoridad") {
      const writeOnlyTabs = ["form", "edit_form", "matrix_import", "ai_inbox"];
      if (writeOnlyTabs.includes(activeTab)) {
        setActiveTab("dashboard");
      }
    }
  }, [userRole, activeTab]);

  // Sync to localStorage
  const saveComplaints = (newComplaints: Complaint[]) => {
    setComplaints(newComplaints);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newComplaints));
  };

  // Add new complaint
  const handleAddComplaint = (newComplaintData: Omit<Complaint, "id">) => {
    // Generate next sequential code
    const year = new Date(newComplaintData.receptionDate).getFullYear();
    const lastNum = complaints.reduce((max, c) => {
      const parts = c.id.split("-");
      if (parts.length === 3) {
        const num = parseInt(parts[2], 10);
        return num > max ? num : max;
      }
      return max;
    }, 100);

    const nextId = `Q-${year}-${lastNum + 1}`;

    const newComplaint: Complaint = {
      ...newComplaintData,
      id: nextId
    };

    const updated = [newComplaint, ...complaints];
    saveComplaints(updated);
    setActiveTab("list");
    setSelectedComplaintId(nextId); // automatically open detail sidebar for the newly added item
  };

  // Update complaint (escalations, resolutions, classifications)
  const handleUpdateComplaint = (updatedComplaint: Complaint) => {
    const updated = complaints.map(c => c.id === updatedComplaint.id ? updatedComplaint : c);
    saveComplaints(updated);
  };

  const handleDeleteComplaint = (id: string) => {
    setModalConfig({
      isOpen: true,
      title: "Eliminar Queja",
      message: `¿Está seguro de que desea eliminar permanentemente la queja ${id}? Esta acción es irreversible y eliminará por completo este registro de la base de datos del Hospital.`,
      confirmText: "Sí, Eliminar Queja",
      cancelText: "Cancelar",
      type: "danger",
      onConfirm: () => {
        saveComplaints(complaints.filter(c => c.id !== id));
        
        // Track as deleted so it doesn't get merged again on reload
        const deletedIds = JSON.parse(localStorage.getItem("DELETED_COMPLAINT_IDS") || "[]") as string[];
        if (!deletedIds.includes(id)) {
          deletedIds.push(id);
          localStorage.setItem("DELETED_COMPLAINT_IDS", JSON.stringify(deletedIds));
        }

        setSelectedComplaintId(null);
        closeModal();
      }
    });
  };

  const handleStartEdit = (complaint: Complaint) => {
    setEditingComplaint(complaint);
    setActiveTab("edit_form");
  };

  // Alerts Count
  const activeAlertsCount = complaints.filter(
    c => (c.status !== Status.RESOLVED && c.status !== Status.DISMISSED) && 
         getComplaintAlertState(c) === "OVERDUE"
  ).length;

  const selectComplaintAndNavigate = (id: string | null) => {
    setSelectedComplaintId(id);
    setActiveTab("list");
  };

  const handleClearAllComplaints = () => {
    setModalConfig({
      isOpen: true,
      title: "Eliminar Todas las Quejas",
      message: "¿La eliminación de todas las quejas registradas es lo que desea? Esta acción dejará el sistema en blanco para que pueda registrar sus propios datos reales del Hospital Nacional Zacamil.",
      confirmText: "Sí, Borrar Todo",
      cancelText: "No, Cancelar",
      type: "danger",
      onConfirm: () => {
        saveComplaints([]);
        // Mark database as cleared
        localStorage.setItem("DATABASE_CLEARED", "true");
        // Also register all default IDs as deleted
        localStorage.setItem("DELETED_COMPLAINT_IDS", JSON.stringify(MOCK_COMPLAINTS.map(c => c.id)));
        
        setSelectedComplaintId(null);
        setActiveTab("dashboard");
        closeModal();
      },
    });
  };

  const handleRestoreSamples = () => {
    setModalConfig({
      isOpen: true,
      title: "Restaurar Ejemplos",
      message: "¿Desea restaurar las quejas de demostración? Esto sobrescribirá los datos actuales con las quejas simuladas del Hospital.",
      confirmText: "Restaurar",
      cancelText: "Cancelar",
      type: "warning",
      onConfirm: () => {
        // Clear deletion tracking states
        localStorage.removeItem("DATABASE_CLEARED");
        localStorage.removeItem("DELETED_COMPLAINT_IDS");
        
        saveComplaints(MOCK_COMPLAINTS);
        setSelectedComplaintId(null);
        setActiveTab("dashboard");
        closeModal();
      },
    });
  };

  const handleExportData = () => {
    try {
      const dataStr = JSON.stringify(complaints, null, 2);
      const blob = new Blob([dataStr], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `zacamil_quejas_respaldo_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      triggerShareToast("Respaldo descargado exitosamente (.json)", "success");
    } catch (error) {
      console.error("Error al exportar datos", error);
      triggerShareToast("Error al generar el respaldo de datos.", "info");
    }
  };

  const handleImportDataText = (jsonText: string) => {
    try {
      const parsed = JSON.parse(jsonText);
      if (Array.isArray(parsed)) {
        saveComplaints(parsed);
        // Clear deleted trace to allow showing all parsed
        localStorage.removeItem("DATABASE_CLEARED");
        localStorage.setItem("DELETED_COMPLAINT_IDS", JSON.stringify([]));
        triggerShareToast("Datos cargados exitosamente (" + parsed.length + " quejas)", "success");
        return true;
      } else {
        triggerShareToast("Formato inválido. Debe ser una lista JSON de quejas.", "info");
        return false;
      }
    } catch (e) {
      triggerShareToast("Error al leer el JSON. Formato corrupto.", "info");
      return false;
    }
  };

  const handleBannerFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      handleImportDataText(text);
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-800">
      
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40 shadow-xs px-6 py-4">
        <div className="max-w-[1550px] mx-auto flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActiveTab("dashboard")}>
            <div className="p-2.5 bg-blue-700 text-white rounded-xl shadow-xs">
              <HeartPulse size={22} className="animate-pulse" />
            </div>
            <div>
              <h1 className="text-md font-extrabold tracking-tight text-slate-800 leading-none flex items-center">
                <span>HOSPITAL NACIONAL ZACAMIL</span>
              </h1>
              <p className="text-[10px] font-bold text-blue-700 tracking-widest uppercase mt-0.5">Control de Calidad y SIS</p>
            </div>
          </div>

          {/* Center Info Banner (Date & UTC) */}
          <div className="hidden lg:flex items-center space-x-4 text-xs text-gray-500 bg-slate-50 px-4 py-2 rounded-xl border border-slate-200">
            <div className="flex items-center space-x-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-semibold text-gray-700">Fecha de Sistema:</span>
              <span className="font-mono text-slate-800">{formatFriendlyDate(TODAY)}</span>
            </div>
            <span className="text-gray-300">|</span>
            <div className="flex items-center">
              <span className="font-semibold text-gray-700">Estado:</span>
              <span className="text-emerald-700 font-bold ml-1.5 bg-emerald-50 py-0.5 px-2 rounded-full border border-emerald-100 text-[10px]">Servidor Activo (Producción)</span>
            </div>
          </div>

          {/* Right Action Widgets */}
          <div className="flex items-center space-x-4">
            
            {/* Compartir Button */}
            <button
              onClick={() => setIsShareModalOpen(true)}
              className="flex items-center space-x-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm transition duration-150 cursor-pointer border border-emerald-500"
              title="Compartir enlace o datos con las autoridades"
            >
              <Share2 size={13} className="text-emerald-100" />
              <span>Compartir</span>
            </button>

            {/* Selector de Rol Directo */}
            <div className="hidden sm:flex items-center space-x-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                onClick={() => {
                  setUserRole("auditor");
                  localStorage.setItem("user_role", "auditor");
                  triggerShareToast("Permisos de Editor habilitados", "success");
                }}
                className={`px-2 py-1 text-[9px] font-bold rounded-lg transition-all flex items-center space-x-1 ${
                  userRole === "auditor"
                    ? "bg-white text-blue-700 shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <Lock size={9} />
                <span>Editor</span>
              </button>
              <button
                onClick={() => {
                  setUserRole("autoridad");
                  localStorage.setItem("user_role", "autoridad");
                  triggerShareToast("Modo Solo Lectura (Autoridad) activado", "info");
                }}
                className={`px-2 py-1 text-[9px] font-bold rounded-lg transition-all flex items-center space-x-1 ${
                  userRole === "autoridad"
                    ? "bg-slate-800 text-amber-400 shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <Eye size={9} />
                <span>Autoridad</span>
              </button>
            </div>

            {/* Urgent Alerts Bell Indicator */}
            <div 
              onClick={() => {
                setActiveTab("list");
              }}
              className="relative p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer transition"
              title={`${activeAlertsCount} quejas vencidas`}
            >
              <Bell size={18} className={activeAlertsCount > 0 ? "animate-bounce" : ""} />
              {activeAlertsCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-red-600 text-white text-[9px] font-bold font-mono rounded-full flex items-center justify-center">
                  {activeAlertsCount}
                </span>
              )}
            </div>

            {/* Profile Avatar Widget */}
            <div className="flex items-center space-x-2 border-l border-slate-200 pl-3">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shadow-xs border transition ${
                userRole === 'autoridad' 
                  ? "bg-slate-800 text-amber-400 border-amber-400" 
                  : "bg-blue-50 text-blue-700 border-blue-200"
              }`}>
                {userRole === 'autoridad' ? "AH" : "A"}
              </div>
              <div className="hidden md:block text-left">
                <p className="text-xs font-bold text-slate-800">
                  {userRole === 'autoridad' ? "Autoridad Hospitalaria" : "Auditor de Calidad"}
                </p>
                <p className="text-[9px] text-slate-400 leading-none">
                  {userRole === 'autoridad' ? "Vista Solo Lectura" : "ID: ADM-2026"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Banner de Modo Solo Lectura */}
      {userRole === 'autoridad' && (
        <div className="bg-amber-500 text-amber-950 font-bold px-6 py-2.5 text-xs text-center flex flex-col md:flex-row items-center justify-center gap-2 border-b border-amber-600 shadow-xs animate-pulse">
          <div className="flex items-center space-x-1.5">
            <Eye size={14} className="text-amber-950 shrink-0" />
            <span>MODO SOLO LECTURA ACTIVADO — Usted está visualizando el sistema como Autoridad Hospitalaria. Las funciones de modificación están deshabilitadas.</span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-amber-800 hidden md:inline">|</span>
            <label className="bg-amber-900 hover:bg-slate-950 text-amber-250 hover:text-white px-2.5 py-1 rounded text-[10px] font-extrabold uppercase tracking-wider cursor-pointer transition shadow-xs flex items-center space-x-1 border border-amber-800">
              <FileUp size={11} />
              <span>Cargar Datos Compartidos (.json)</span>
              <input
                type="file"
                accept=".json"
                className="hidden"
                onChange={handleBannerFileChange}
              />
            </label>
          </div>
        </div>
      )}

      {/* Main Container */}
      <div className="flex-1 max-w-[1550px] w-full mx-auto p-4 md:p-6 flex flex-col md:flex-row gap-6">
        
        {/* Navigation Sidebar */}
        <aside className="md:w-64 shrink-0 space-y-2">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-1">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-3 mb-2">Operaciones</p>
            
            {/* Tab 1: Dashboard */}
            <button
              onClick={() => { setActiveTab("dashboard"); setSelectedComplaintId(null); }}
              className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition duration-150 ${
                activeTab === "dashboard" 
                  ? "bg-blue-700 text-white shadow-sm" 
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
              }`}
            >
              <LayoutDashboard size={16} />
              <span>Resumen Ejecutivo</span>
            </button>

            {/* Tab 2: Directory */}
            <button
              onClick={() => setActiveTab("list")}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition duration-150 ${
                activeTab === "list" 
                  ? "bg-blue-700 text-white shadow-sm" 
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
              }`}
            >
              <div className="flex items-center space-x-3">
                <ListTodo size={16} />
                <span>Bandeja de Quejas</span>
              </div>
              {activeAlertsCount > 0 && activeTab !== "list" && (
                <span className="px-1.5 py-0.5 text-[9px] font-bold font-mono rounded-md bg-rose-100 text-rose-800 animate-pulse">
                  {activeAlertsCount} venc.
                </span>
              )}
            </button>

            {/* Tab 3: Form */}
            {userRole !== 'autoridad' && (
              <button
                onClick={() => { setActiveTab("form"); setSelectedComplaintId(null); }}
                className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition duration-150 ${
                  activeTab === "form" 
                    ? "bg-blue-700 text-white shadow-sm" 
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
                }`}
              >
                <PlusCircle size={16} />
                <span>Registrar Nueva Queja</span>
              </button>
            )}

            {/* Tab 3.2: Import Matrix */}
            {userRole !== 'autoridad' && (
              <button
                onClick={() => { setActiveTab("matrix_import"); setSelectedComplaintId(null); }}
                className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition duration-150 ${
                  activeTab === "matrix_import" 
                    ? "bg-blue-700 text-white shadow-sm" 
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
                }`}
              >
                <FileSpreadsheet size={16} className={activeTab === "matrix_import" ? "text-emerald-300" : "text-emerald-600"} />
                <span>Importar Matriz</span>
              </button>
            )}

            {/* Tab 3.5: AI Inbox */}
            {userRole !== 'autoridad' && (
              <button
                onClick={() => { setActiveTab("ai_inbox"); setSelectedComplaintId(null); }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition duration-150 ${
                  activeTab === "ai_inbox" 
                    ? "bg-blue-700 text-white shadow-sm" 
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
                }`}
              >
                <div className="flex items-center space-x-3">
                  <Inbox size={16} className={activeTab === "ai_inbox" ? "text-yellow-300" : "text-blue-600"} />
                  <span>Bandeja de Entrada AI</span>
                </div>
                <span className="px-1.5 py-0.5 text-[8px] font-extrabold uppercase tracking-wider rounded bg-blue-100 text-blue-800 animate-pulse border border-blue-200">
                  AI
                </span>
              </button>
            )}

            {/* Tab 4: Organigrama */}
            <button
              onClick={() => { setActiveTab("organigrama"); setSelectedComplaintId(null); }}
              className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition duration-150 ${
                activeTab === "organigrama" 
                  ? "bg-blue-700 text-white shadow-sm" 
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
              }`}
            >
              <Network size={16} />
              <span>Organigrama y Escalación</span>
            </button>

            {/* Tab 4.5: Patients */}
            <button
              onClick={() => { setActiveTab("patients"); setSelectedComplaintId(null); }}
              className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition duration-150 ${
                activeTab === "patients" 
                  ? "bg-blue-700 text-white shadow-sm" 
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
              }`}
            >
              <UserCheck size={16} />
              <span>Expediente de Pacientes</span>
            </button>

            {/* Tab 5: Reports */}
            <button
              onClick={() => { setActiveTab("reports"); setSelectedComplaintId(null); }}
              className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition duration-150 ${
                activeTab === "reports" 
                  ? "bg-blue-700 text-white shadow-sm" 
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
              }`}
            >
              <BarChart3 size={16} />
              <span>Reportes Mensuales</span>
            </button>
          </div>

          {/* Quick Help Box */}
          <div className="bg-slate-800 text-white border border-slate-900 rounded-2xl p-5 shadow-sm hidden md:block relative overflow-hidden">
            <div className="relative z-10">
              <h5 className="text-[11px] font-bold uppercase tracking-wider text-blue-400">Auditoría Médica SIS</h5>
              <p className="text-[11px] text-slate-300 mt-1.5 leading-relaxed">
                Las quejas en el **Buzón SIS** no poseen área catalogada. Utilice la opción de **Asignar Área** dentro del detalle de la queja para asignarle un flujo de responsabilidad y plazos.
              </p>
            </div>
            <div className="absolute top-0 right-0 w-24 h-24 bg-blue-600/10 rounded-full blur-xl -mr-12 -mt-12 pointer-events-none"></div>
          </div>

          {/* Database Control Card */}
          {userRole === 'autoridad' ? (
            <div className="bg-gradient-to-br from-slate-800 to-slate-900 text-white rounded-2xl p-4 shadow-sm space-y-3 block border border-slate-950">
              <h5 className="text-[10px] font-bold text-amber-400 uppercase tracking-widest px-1 flex items-center space-x-1">
                <Eye size={12} />
                <span>Vista de Autoridad</span>
              </h5>
              <p className="text-[10.5px] text-slate-300 leading-normal px-1">
                Usted está explorando la información registrada por la Oficina de Auditoría en tiempo real. Puede descargar un respaldo de consulta de los expedientes actuales en cualquier momento.
              </p>
              <div className="space-y-2 pt-1">
                <button
                  onClick={handleExportData}
                  className="w-full px-3 py-2 bg-slate-700 hover:bg-slate-650 text-amber-300 hover:text-amber-200 border border-slate-600 font-bold text-[10px] rounded-lg transition duration-150 flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  <Download size={12} />
                  <span>Descargar Datos (.json)</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3 block">
              <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Base de Datos Local</h5>
              <p className="text-[10px] text-slate-500 leading-normal px-1">
                Elimine todos los registros cargados para dejar el sistema en blanco, o restablézcalos en cualquier momento.
              </p>
              <div className="space-y-2 pt-1">
                <button
                  onClick={handleClearAllComplaints}
                  className="w-full px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 hover:text-rose-800 font-bold text-[10px] rounded-lg transition duration-150 flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  <Trash2 size={12} />
                  <span>Borrar Todos los Registros</span>
                </button>
                <button
                  onClick={handleRestoreSamples}
                  className="w-full px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 hover:text-blue-800 font-bold text-[10px] rounded-lg transition duration-150 flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  <RotateCcw size={12} />
                  <span>Restaurar Ejemplos</span>
                </button>
              </div>
            </div>
          )}
        </aside>

        {/* Workspace Display Area */}
        <main className="flex-1 min-w-0">
          {activeTab === "dashboard" && (
            <Dashboard 
              complaints={complaints}
              onSelectComplaint={selectComplaintAndNavigate}
              onNavigateToTab={setActiveTab}
            />
          )}

          {activeTab === "list" && (
            <ComplaintList 
              complaints={complaints}
              selectedComplaintId={selectedComplaintId}
              onSelectComplaint={setSelectedComplaintId}
              onUpdateComplaint={handleUpdateComplaint}
              onDeleteComplaint={handleDeleteComplaint}
              onEditComplaint={handleStartEdit}
              readOnly={userRole === "autoridad"}
            />
          )}

          {activeTab === "form" && (
            <ComplaintForm 
              onSubmit={handleAddComplaint}
              onCancel={() => setActiveTab("dashboard")}
              complaints={complaints}
            />
          )}

          {activeTab === "edit_form" && editingComplaint && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
                <div>
                  <h3 className="font-bold text-slate-800 text-sm">Modificar Expediente: {editingComplaint.id}</h3>
                  <p className="text-xs text-slate-500">Actualice la información de la queja registrada.</p>
                </div>
                <button
                  onClick={() => {
                    setEditingComplaint(null);
                    setActiveTab("list");
                  }}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition"
                >
                  Regresar a la Lista
                </button>
              </div>
              <ComplaintForm 
                initialComplaint={editingComplaint}
                onSubmit={(updatedFields) => {
                  const updatedList = complaints.map(c => 
                    c.id === editingComplaint.id ? { ...c, ...updatedFields } : c
                  );
                  saveComplaints(updatedList);
                  setEditingComplaint(null);
                  setActiveTab("list");
                  setSelectedComplaintId(editingComplaint.id);
                }}
                onCancel={() => {
                  setEditingComplaint(null);
                  setActiveTab("list");
                }}
                complaints={complaints}
              />
            </div>
          )}

          {activeTab === "ai_inbox" && (
            <AIInboxView 
              onAddComplaint={handleAddComplaint}
              onCancel={() => setActiveTab("dashboard")}
            />
          )}

          {activeTab === "matrix_import" && (
            <MatrixImportView 
              onAddComplaint={handleAddComplaint}
              onImportComplete={() => setActiveTab("list")}
            />
          )}

          {activeTab === "organigrama" && (
            <OrganigramaView 
              complaints={complaints}
            />
          )}

          {activeTab === "patients" && (
            <PatientsView 
              complaints={complaints}
              onSelectComplaint={selectComplaintAndNavigate}
            />
          )}

          {activeTab === "reports" && (
            <ReportsView 
              complaints={complaints}
            />
          )}
        </main>

      </div>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-250 py-4 px-6 text-center text-xs text-gray-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>© 2026 Hospital Nacional Zacamil - Sistema de Seguimiento de Quejas.</p>
          <p className="text-[11px] font-mono text-gray-400">Auditoría de Inconformidades y Tiempos de Respuesta S.I.S.</p>
        </div>
      </footer>

      {/* Custom Confirmation Modal */}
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

      {/* Share Modal */}
      {isShareModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-100 space-y-4 animate-scaleUp">
            
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2 text-slate-800 font-extrabold">
                <Share2 size={18} className="text-emerald-600" />
                <h3 className="text-xs uppercase tracking-wide">Compartir con Autoridades</h3>
              </div>
              <button
                onClick={() => setIsShareModalOpen(false)}
                className="text-slate-400 hover:text-slate-650 p-1 bg-slate-50 hover:bg-slate-100 rounded-lg transition cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Debido a que el sistema opera de manera local y segura en el navegador, para compartir los datos reales ingresados con sus directores o jefaturas sin que puedan modificar nada, siga este sencillo procedimiento:
            </p>

            <div className="space-y-4 pt-1">
              {/* Paso 1 */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <div className="flex items-center space-x-2">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px] flex items-center justify-center">1</span>
                  <h4 className="text-xs font-bold text-slate-800">Exportar Base de Datos actual</h4>
                </div>
                <p className="text-[11px] text-slate-500 leading-normal pl-7">
                  Descargue un archivo de respaldo con todos los expedientes, notas y clasificaciones de triaje que ha registrado.
                </p>
                <div className="pl-7">
                  <button
                    onClick={handleExportData}
                    className="flex items-center space-x-1.5 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-[10.5px] rounded-lg transition shadow-xs cursor-pointer"
                  >
                    <Download size={12} />
                    <span>Descargar Archivo de Datos (.json)</span>
                  </button>
                </div>
              </div>

              {/* Paso 2 */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <div className="flex items-center space-x-2">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px] flex items-center justify-center">2</span>
                  <h4 className="text-xs font-bold text-slate-800">Copiar Enlace de Solo Lectura</h4>
                </div>
                <p className="text-[11px] text-slate-500 leading-normal pl-7">
                  Comparta este enlace especial. Al abrirlo, el sistema de la autoridad entrará automáticamente en <strong>Modo Solo Lectura</strong> para proteger la información de modificaciones.
                </p>
                <div className="pl-7 flex space-x-2">
                  <input
                    type="text"
                    readOnly
                    value={`${window.location.origin}${window.location.pathname}?role=autoridad`}
                    className="flex-1 px-2.5 py-1.5 border border-slate-300 rounded-lg text-[10px] bg-slate-100 font-mono text-slate-600 focus:outline-none"
                  />
                  <button
                    onClick={() => {
                      const url = new URL(window.location.href);
                      url.searchParams.set("role", "autoridad");
                      navigator.clipboard.writeText(url.toString());
                      triggerShareToast("¡Enlace de solo lectura copiado!", "success");
                    }}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-[10.5px] rounded-lg transition shadow-xs whitespace-nowrap cursor-pointer"
                  >
                    Copiar Enlace
                  </button>
                </div>
              </div>

              {/* Paso 3 */}
              <div className="p-3 bg-blue-50/40 rounded-xl border border-blue-100 space-y-1.5">
                <div className="flex items-center space-x-2">
                  <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-800 font-bold text-[10px] flex items-center justify-center">3</span>
                  <h4 className="text-xs font-bold text-blue-900">¿Cómo lo visualiza la autoridad?</h4>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed pl-7">
                  Su director abrirá el enlace copiado y verá el banner de <strong>Modo Solo Lectura</strong>. Simplemente deberá hacer clic en el botón <strong>"Cargar Datos Compartidos"</strong> en el banner superior y seleccionar el archivo de datos (.json) que usted le envió.
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setIsShareModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition cursor-pointer"
              >
                Entendido / Cerrar
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Share Toast Notification Feedback */}
      {shareToast.show && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg flex items-center space-x-2.5 border border-slate-800 animate-slideUp text-xs font-bold">
          {shareToast.type === 'success' ? (
            <span className="text-emerald-400 text-sm">✓</span>
          ) : (
            <span className="text-blue-400 text-sm">ℹ</span>
          )}
          <span>{shareToast.message}</span>
        </div>
      )}

    </div>
  );
}
