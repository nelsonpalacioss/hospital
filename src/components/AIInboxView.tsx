import React, { useState, useRef } from "react";
import { 
  Inbox, 
  Sparkles, 
  Upload, 
  FileText, 
  Check, 
  X, 
  AlertCircle, 
  Loader2, 
  ArrowRight,
  ShieldCheck,
  Building2,
  Calendar,
  AlertTriangle
} from "lucide-react";
import { Complaint, Priority, Status } from "../types";
import { ORGANIGRAMA, getAreaFullName } from "../data/organigrama";

interface AIInboxViewProps {
  onAddComplaint: (complaint: Omit<Complaint, "id">) => void;
  onCancel: () => void;
}

export default function AIInboxView({ onAddComplaint, onCancel }: AIInboxViewProps) {
  const [inputText, setInputText] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileContentBase64, setFileContentBase64] = useState<string | null>(null);
  const [fileMimeType, setFileMimeType] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Result from Gemini analysis
  const [aiResult, setAiResult] = useState<any | null>(null);

  // Ref for manual file input click
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Staggered reading messages
  const loadingSteps = [
    "Leyendo contenido del documento...",
    "Digitalizando texto con Gemini AI...",
    "Analizando contexto clínico y urgencia...",
    "Calculando prioridad y nivel de escalación Zacamil...",
    "Clasificando departamento u unidad del organigrama..."
  ];

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const processFile = (file: File) => {
    setSelectedFile(file);
    setError(null);
    setAiResult(null);

    const reader = new FileReader();

    // If it's a text file, let's read it and populate the input text
    if (file.type.startsWith("text/") || file.name.endsWith(".txt") || file.name.endsWith(".log")) {
      reader.onload = (e) => {
        const text = e.target?.result as string;
        setInputText(text);
      };
      reader.readAsText(file);
    } else if (file.type.startsWith("image/") || file.type === "application/pdf") {
      // For images or PDFs, read as base64 to send to Gemini if needed
      reader.onload = (e) => {
        const result = e.target?.result as string;
        // Extract raw base64 data from DataURL
        const commaIndex = result.indexOf(",");
        if (commaIndex !== -1) {
          setFileContentBase64(result.substring(commaIndex + 1));
          setFileMimeType(file.type);
        }
      };
      reader.readAsDataURL(file);
    } else {
      setError("Tipo de archivo no soportado de forma directa. Se intentará leer como texto general.");
      reader.onload = (e) => {
        const text = e.target?.result as string;
        setInputText(text);
      };
      reader.readAsText(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const handleSelectFileClick = () => {
    fileInputRef.current?.click();
  };

  // Analyze complaint using server-side Gemini API
  const handleAnalyze = async () => {
    if (!inputText.trim() && !fileContentBase64) {
      setError("Por favor, ingrese un texto de queja o suba un archivo (imagen, pdf o texto).");
      return;
    }

    setIsLoading(true);
    setError(null);
    setLoadingStep(0);

    // Dynamic loading steps simulation
    const interval = setInterval(() => {
      setLoadingStep((prev) => (prev < loadingSteps.length - 1 ? prev + 1 : prev));
    }, 2200);

    try {
      const response = await fetch("/api/analyze-complaint", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          text: inputText,
          fileContent: fileContentBase64,
          fileName: selectedFile?.name,
          mimeType: fileMimeType
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Fallo al clasificar la queja con IA.");
      }

      const data = await response.json();
      setAiResult(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "No se pudo conectar con el servicio de análisis de Gemini. Verifique que la clave de API esté configurada en Configuración > Secretos.");
    } finally {
      clearInterval(interval);
      setIsLoading(false);
    }
  };

  // Save the classified complaint
  const handleConfirmAndAdd = () => {
    if (!aiResult) return;

    // Map priority string safely - default to High
    let mappedPriority = Priority.HIGH;
    if (aiResult.priority === "Baja") mappedPriority = Priority.LOW;
    else if (aiResult.priority === "Alta") mappedPriority = Priority.HIGH;
    else if (aiResult.priority === "Crítica") mappedPriority = Priority.CRITICAL;
    else if (aiResult.priority === "Media") mappedPriority = Priority.MEDIUM;

    // Auto-calculate deadlines - all priorities get exactly 24 hours (1 day)
    const receptionDate = new Date().toISOString().split('T')[0];
    const deadline = new Date();
    deadline.setDate(deadline.getDate() + 1); // 24 hours
    const deadlineDate = deadline.toISOString().split('T')[0];

    // Standardize structure for the app
    const newComplaint: Omit<Complaint, "id"> = {
      title: aiResult.title || "Queja Clasificada por IA",
      description: aiResult.description || "Sin descripción",
      patientName: aiResult.patientName || "Anónimo",
      patientContact: aiResult.patientContact || "",
      complainantName: aiResult.complainantName || undefined,
      complainantContact: aiResult.complainantContact || undefined,
      complainantRelation: aiResult.complainantRelation || undefined,
      complainantDui: aiResult.complainantDui || undefined,
      receptionDate,
      deadlineDate,
      priority: mappedPriority,
      status: Status.PENDING,
      divisionId: aiResult.divisionId || "sis",
      departmentId: aiResult.departmentId || undefined,
      unitId: aiResult.unitId || undefined,
      isSisBacklog: aiResult.isSisBacklog !== undefined ? aiResult.isSisBacklog : true,
      sisNotes: aiResult.sisNotes || "Procesado automáticamente vía Bandeja de Entrada única AI.",
      escalationCount: 0,
      attachment: selectedFile ? {
        name: selectedFile.name,
        size: selectedFile.size,
        type: selectedFile.type,
        base64: fileContentBase64 || undefined
      } : undefined
    };

    onAddComplaint(newComplaint);
  };

  return (
    <div className="space-y-6">
      
      {/* Visual Header */}
      <div className="bg-gradient-to-r from-blue-800 to-indigo-900 text-white rounded-2xl p-6 shadow-md relative overflow-hidden">
        <div className="relative z-10 space-y-2">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 bg-blue-500/25 text-blue-200 text-[10px] font-extrabold uppercase tracking-widest rounded-full border border-blue-400/30">
            <Sparkles size={11} className="text-yellow-300 animate-spin" />
            <span>Módulo Inteligente Gemini</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight font-sans">
            Bandeja de Entrada Única con IA
          </h2>
          <p className="text-blue-100/90 text-xs max-w-2xl leading-relaxed">
            Suba un archivo de queja (carta escaneada, transcripción, foto de hoja de reclamación o PDF de correo) o pegue el texto completo. La Inteligencia Artificial analizará el caso, identificará al paciente, asignará la prioridad médica e identificará el área responsable del organigrama Zacamil automáticamente.
          </p>
        </div>
        <div className="absolute top-1/2 right-4 -translate-y-1/2 opacity-10 pointer-events-none hidden md:block">
          <Inbox size={150} />
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        
        {/* Input Column */}
        <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest px-1">Cargar Documento o Pegar Texto</h3>
          
          {/* Drag and Drop Zone */}
          <div 
            className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition ${
              dragActive 
                ? "border-blue-600 bg-blue-50/50" 
                : "border-slate-300 hover:border-slate-400 hover:bg-slate-50"
            }`}
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            onClick={handleSelectFileClick}
          >
            <input 
              type="file" 
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden" 
              accept=".txt,.log,.pdf,.png,.jpg,.jpeg"
            />
            <div className="flex flex-col items-center space-y-2">
              <div className="p-3 bg-blue-50 text-blue-700 rounded-full">
                <Upload size={22} />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800">Arrastre un archivo aquí o haga clic para buscar</p>
                <p className="text-[10px] text-slate-500 mt-1">Soporta: .txt, .pdf, imágenes (.png, .jpg, .jpeg)</p>
              </div>
            </div>
          </div>

          {/* Selected File Status */}
          {selectedFile && (
            <div className="bg-slate-50 border border-slate-200 px-3 py-2.5 rounded-lg flex items-center justify-between">
              <div className="flex items-center space-x-2 min-w-0">
                <FileText size={16} className="text-blue-600 shrink-0" />
                <span className="text-xs font-bold text-slate-700 truncate">{selectedFile.name}</span>
                <span className="text-[9px] text-slate-400 shrink-0 font-mono">({(selectedFile.size / 1024).toFixed(1)} KB)</span>
              </div>
              <button 
                onClick={() => {
                  setSelectedFile(null);
                  setFileContentBase64(null);
                  setFileMimeType(null);
                  setInputText("");
                }}
                className="text-slate-400 hover:text-rose-600 p-1 rounded transition cursor-pointer"
                title="Quitar archivo"
              >
                <X size={14} />
              </button>
            </div>
          )}

          {/* Textarea Fallback / Paste Area */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">O Pegue el Texto del Reclamo:</label>
            <textarea
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Ej. 'El paciente Juan Pérez reporta que asistió hoy a la Unidad de Emergencia y tuvo que esperar más de 4 horas para ser atendido. Además, el enfermero a cargo le contestó de mala manera cuando consultó por su turno...'"
              rows={8}
              className="w-full text-xs p-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-700 font-sans"
            />
          </div>

          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3 rounded-lg text-xs flex items-start space-x-2">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Analyze Trigger Buttons */}
          <div className="flex space-x-3 pt-2">
            <button
              onClick={handleAnalyze}
              disabled={isLoading || (!inputText.trim() && !fileContentBase64)}
              className="flex-1 py-2.5 px-4 bg-gradient-to-r from-blue-700 to-indigo-800 hover:from-blue-800 hover:to-indigo-900 disabled:from-slate-100 disabled:to-slate-100 text-white disabled:text-slate-400 font-bold text-xs rounded-xl transition duration-150 flex items-center justify-center space-x-2 shadow-xs cursor-pointer disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Analizando...</span>
                </>
              ) : (
                <>
                  <Sparkles size={14} className="text-yellow-300" />
                  <span>Analizar y Calificar con IA</span>
                </>
              )}
            </button>
            
            <button
              onClick={onCancel}
              className="px-4 py-2.5 border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold text-xs rounded-xl transition cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        </div>

        {/* Results Column */}
        <div className="lg:col-span-6 space-y-4">
          
          {/* Default state */}
          {!isLoading && !aiResult && (
            <div className="h-full bg-slate-50 rounded-xl border-2 border-dashed border-slate-200 p-8 flex flex-col items-center justify-center text-center min-h-[350px]">
              <div className="p-4 bg-slate-100 text-slate-400 rounded-full mb-3">
                <Inbox size={32} />
              </div>
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-widest">Esperando Documento</h4>
              <p className="text-xs text-slate-500 max-w-sm mt-1.5 leading-relaxed">
                Ingrese texto o arrastre un documento en la columna izquierda y presione <strong>Analizar y Calificar con IA</strong> para ver los resultados estructurados.
              </p>
            </div>
          )}

          {/* Loading state with animations */}
          {isLoading && (
            <div className="bg-white rounded-xl border border-slate-200 p-8 flex flex-col items-center justify-center text-center min-h-[400px] shadow-sm space-y-5">
              <div className="relative">
                <div className="w-16 h-16 rounded-full border-4 border-blue-100 border-t-blue-700 animate-spin" />
                <Sparkles size={20} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-yellow-400 animate-pulse" />
              </div>
              <div className="space-y-1.5">
                <h4 className="text-sm font-bold text-slate-800 animate-pulse">Gemini Analizando Reclamo</h4>
                <p className="text-xs text-slate-500 font-medium">{loadingSteps[loadingStep]}</p>
              </div>
              <div className="w-48 bg-slate-100 h-1 rounded-full overflow-hidden">
                <div 
                  className="bg-blue-600 h-full transition-all duration-1000" 
                  style={{ width: `${((loadingStep + 1) / loadingSteps.length) * 100}%` }}
                />
              </div>
            </div>
          )}

          {/* AI Success Classification Result Form */}
          {aiResult && !isLoading && (
            <div className="bg-white rounded-xl border border-blue-200 p-5 shadow-md space-y-5 border-t-4 border-t-blue-700">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h4 className="text-[10px] font-bold text-blue-700 uppercase tracking-widest">Resultado del Análisis Inteligente</h4>
                  <p className="text-xs font-bold text-slate-800">Calificación Automática de Queja</p>
                </div>
                <div className="flex items-center space-x-1 bg-emerald-50 text-emerald-800 px-2 py-1 rounded border border-emerald-100 text-[10px] font-extrabold uppercase">
                  <ShieldCheck size={12} />
                  <span>Clasificado</span>
                </div>
              </div>

              {/* Visualized extracted parameters */}
              <div className="space-y-4 text-xs">
                
                {/* Title */}
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-150">
                  <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider block">Título Formateado (Generado)</span>
                  <p className="font-extrabold text-slate-800 text-sm mt-0.5">{aiResult.title}</p>
                </div>

                {/* Patient Information */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-150">
                    <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider block">Paciente</span>
                    <p className="font-bold text-slate-800 mt-0.5 truncate">{aiResult.patientName}</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-150">
                    <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider block">Contacto</span>
                    <p className="font-mono text-slate-700 mt-0.5 truncate">
                      {aiResult.patientContact || "No especificado"}
                    </p>
                  </div>
                </div>

                {/* Complainant Information (extracted by AI if exists) */}
                {aiResult.complainantName && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="bg-blue-50/20 p-3 rounded-xl border border-blue-100/60">
                      <span className="text-[9px] font-extrabold text-blue-800 uppercase tracking-wider block">Denunciante</span>
                      <p className="font-bold text-slate-800 mt-0.5 truncate">{aiResult.complainantName}</p>
                    </div>
                    <div className="bg-blue-50/20 p-3 rounded-xl border border-blue-100/60">
                      <span className="text-[9px] font-extrabold text-blue-800 uppercase tracking-wider block">DUI</span>
                      <p className="font-mono text-slate-700 mt-0.5 truncate font-bold">
                        {aiResult.complainantDui || "No especificado"}
                      </p>
                    </div>
                    <div className="bg-blue-50/20 p-3 rounded-xl border border-blue-100/60">
                      <span className="text-[9px] font-extrabold text-blue-800 uppercase tracking-wider block">Contacto</span>
                      <p className="font-mono text-slate-700 mt-0.5 truncate">
                        {aiResult.complainantContact || "No especificado"}
                      </p>
                    </div>
                    <div className="bg-blue-50/20 p-3 rounded-xl border border-blue-100/60">
                      <span className="text-[9px] font-extrabold text-blue-800 uppercase tracking-wider block">Relación</span>
                      <p className="font-bold text-blue-900 mt-0.5 truncate">
                        {aiResult.complainantRelation || "No especificada"}
                      </p>
                    </div>
                  </div>
                )}

                {/* Priority & Responsibility Division */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-150 flex items-center justify-between">
                    <div>
                      <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider block">Prioridad Calculada</span>
                      <p className="font-extrabold text-slate-800 mt-0.5">{aiResult.priority}</p>
                    </div>
                    <span className={`w-2.5 h-2.5 rounded-full ${
                      aiResult.priority === "Crítica" ? "bg-rose-600 animate-ping" :
                      aiResult.priority === "Alta" ? "bg-amber-500" :
                      aiResult.priority === "Media" ? "bg-blue-500" : "bg-slate-400"
                    }`} />
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-150">
                    <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider block">Buzón SIS Directo</span>
                    <p className="font-bold text-slate-800 mt-0.5">
                      {aiResult.isSisBacklog ? "SÍ (Asignación Pendiente)" : "NO (Auto-asignado)"}
                    </p>
                  </div>
                </div>

                {/* Area Assignation */}
                <div className="bg-blue-50/50 p-3 rounded-xl border border-blue-100 flex items-start space-x-2">
                  <Building2 size={16} className="text-blue-700 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[9px] font-extrabold text-blue-700 uppercase tracking-wider block">Área Destinataria Zacamil</span>
                    <p className="font-bold text-slate-800 mt-0.5">
                      {getAreaFullName(aiResult.divisionId, aiResult.departmentId, aiResult.unitId)}
                    </p>
                  </div>
                </div>

                {/* Description summary */}
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Resumen de Hechos (Formatificado)</span>
                  <p className="text-slate-750 bg-slate-50 p-3 rounded-xl border border-slate-150 text-xs leading-relaxed max-h-32 overflow-y-auto">
                    {aiResult.description}
                  </p>
                </div>

                {/* AI Rationale / SIS Notes */}
                {aiResult.sisNotes && (
                  <div className="bg-amber-50/70 border border-amber-150 p-3 rounded-xl text-[11px] text-amber-900 leading-relaxed flex space-x-2">
                    <AlertTriangle size={14} className="shrink-0 mt-0.5 text-amber-700" />
                    <div>
                      <strong>Criterio de la Inteligencia Artificial:</strong> {aiResult.sisNotes}
                    </div>
                  </div>
                )}
              </div>

              {/* Action confirmations */}
              <div className="pt-2 border-t border-slate-100 flex space-x-3">
                <button
                  onClick={handleConfirmAndAdd}
                  className="flex-1 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  <Check size={14} />
                  <span>Aceptar y Registrar en la Base de Datos</span>
                </button>
                <button
                  onClick={() => setAiResult(null)}
                  className="px-3 py-2.5 border border-slate-200 text-slate-500 hover:bg-slate-50 font-semibold text-xs rounded-xl transition cursor-pointer"
                  title="Descartar y re-intentar"
                >
                  Re-analizar
                </button>
              </div>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
