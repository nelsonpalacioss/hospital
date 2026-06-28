import React, { useState } from "react";
import { Complaint, Priority, Status } from "../types";
import { ORGANIGRAMA } from "../data/organigrama";
import { TODAY } from "../utils/dateUtils";
import { 
  Clipboard, 
  HelpCircle, 
  CheckCircle2, 
  AlertCircle, 
  Trash2, 
  Plus, 
  ArrowRight, 
  FileSpreadsheet, 
  FileText,
  Sparkles,
  Info
} from "lucide-react";

interface MatrixImportViewProps {
  onAddComplaint: (complaint: Omit<Complaint, "id">) => void;
  onImportComplete?: () => void;
}

interface ParsedRow {
  title: string;
  description: string;
  patientName: string;
  patientContact: string;
  priority: Priority;
  divisionId: string;
  receptionDate: string;
  isValid: boolean;
  errors: string[];
}

export default function MatrixImportView({ onAddComplaint, onImportComplete }: MatrixImportViewProps) {
  const [rawText, setRawText] = useState("");
  const [delimiter, setDelimiter] = useState<"auto" | "\t" | "," | ";">("auto");
  const [hasHeader, setHasHeader] = useState(true);
  const [parsedRows, setParsedRows] = useState<ParsedRow[]>([]);
  const [showHelp, setShowHelp] = useState(false);
  const [importStats, setImportStats] = useState<{ success: number; failed: number } | null>(null);

  // Example matrices
  const exampleHospitalTSV = `Insatisfacción\tNombre del que reporta la queja\tDUI\tTeléfono\tCorreo\tNOMBRE DE USUARIO ( PACIENTE)\tAREA DE ATENCION\n` +
    `No se pudieron realizar los exámenes de sangre básicos esta mañana debido a escasez de reactivos en Laboratorio.\tCarlos Manuel Flores\t01234567-8\t7788-9900\tcarlos@email.com\tCarlos Manuel Flores\tLaboratorio\n` +
    `Paciente de la tercera edad esperó más de 4 horas en sala de espera de Emergencias sin ser clasificado por Triage.\tAnonymous\t\t\t\t\tÁrea Médica\n` +
    `Trato inadecuado y actitud negativa por parte del personal de la ventanilla 3 en la entrega de medicamentos.\tMaría Julia Gómez\t08765432-1\t7122-3344\tmaria.gomez@gmail.com\tMaría Julia Gómez\tFarmacia\n` +
    `El sistema de aire acondicionado en la sala de hospitalización de Pediatría no enfría adecuadamente, causando calor excesivo.\tJuan José Ramos\t04561234-9\t6099-8877\t\tJuan José Ramos\tPediatría`;

  const exampleHospitalCSV = `Insatisfacción,Nombre del que reporta la queja,DUI,Teléfono,Correo,NOMBRE DE USUARIO ( PACIENTE),AREA DE ATENCION\n` +
    `Espera excesiva en consulta externa: la cita de las 8:00 AM fue atendida hasta casi las 12:00 MD.,Rosa Elvira Peña,03124567-4,2233-4455,,Rosa Elvira Peña,Consulta Externa\n` +
    `El ascensor principal del edificio de hospitalización general de visitas lleva tres días averiado.,Anonimo,,,,,,Área Administrativa`;

  // Helper classifier for division/department mapping
  const mapDivision = (rawDivision: string): string => {
    let divisionId = "sis"; // default fallback is SIS
    const cleanDiv = rawDivision.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    
    if (
      cleanDiv.includes("planif") || cleanDiv.includes("calidad") || cleanDiv.includes("uoc") ||
      cleanDiv.includes("dtic") || cleanDiv.includes("tecnolo") || cleanDiv.includes("direc") ||
      cleanDiv.includes("subdirec") || cleanDiv.includes("comite") ||
      cleanDiv.includes("epidemi") || cleanDiv.includes("iaas") || cleanDiv.includes("estadist") ||
      cleanDiv.includes("ufi") || cleanDiv.includes("finan") || cleanDiv.includes("audit") ||
      cleanDiv.includes("jurid") || cleanDiv.includes("cumpli") || cleanDiv.includes("soborno") ||
      cleanDiv.includes("udp") || cleanDiv.includes("profesional") || cleanDiv.includes("proyect") ||
      cleanDiv.includes("compra") || cleanDiv.includes("ucp") || cleanDiv.includes("magister") ||
      cleanDiv.includes("gestora")
    ) {
      divisionId = "direccion";
    } else if (
      cleanDiv.includes("med") || cleanDiv.includes("cir") || cleanDiv.includes("ped") || 
      cleanDiv.includes("gine") || cleanDiv.includes("obstet") || cleanDiv.includes("urg") || 
      cleanDiv.includes("emer") || cleanDiv.includes("sala") || cleanDiv.includes("cons")
    ) {
      divisionId = "medica";
    } else if (cleanDiv.includes("prog") || cleanDiv.includes("espe") || cleanDiv.includes("oft")) {
      divisionId = "programas";
    } else if (cleanDiv.includes("enf") || cleanDiv.includes("cuid") || cleanDiv.includes("pabell")) {
      divisionId = "enfermeria";
    } else if (
      cleanDiv.includes("serv") || cleanDiv.includes("apoy") || cleanDiv.includes("farm") || 
      cleanDiv.includes("lab") || cleanDiv.includes("diet") || cleanDiv.includes("cocin")
    ) {
      divisionId = "servicios_apoyo";
    } else if (
      cleanDiv.includes("adm") || cleanDiv.includes("gen") || 
      cleanDiv.includes("presu") || cleanDiv.includes("recurs")
    ) {
      divisionId = "administrativa";
    } else if (
      cleanDiv.includes("sis") || cleanDiv.includes("cat") || cleanDiv.includes("atencion") || 
      cleanDiv.includes("oac") || cleanDiv.includes("queja")
    ) {
      divisionId = "sis";
    }
    return divisionId;
  };

  // Process text and parse columns
  const handleParseText = () => {
    if (!rawText.trim()) return;

    let lines = rawText.split(/\r?\n/).map(line => line.trim()).filter(line => line.length > 0);
    if (lines.length === 0) return;

    // Detect delimiter
    let activeDelim: string = ",";
    if (delimiter === "auto") {
      const firstLine = lines[0];
      const tabsCount = (firstLine.match(/\t/g) || []).length;
      const semicolonsCount = (firstLine.match(/;/g) || []).length;
      const commasCount = (firstLine.match(/,/g) || []).length;

      if (tabsCount > semicolonsCount && tabsCount > commasCount) {
        activeDelim = "\t";
      } else if (semicolonsCount > commasCount) {
        activeDelim = ";";
      } else {
        activeDelim = ",";
      }
    } else {
      activeDelim = delimiter;
    }

    const tempHeaderCols = parseLine(lines[0], activeDelim);
    
    // Check if the first row actually looks like a header line (contains typical keywords)
    let isHeaderActual = false;
    if (hasHeader && tempHeaderCols.length > 0) {
      tempHeaderCols.forEach((col) => {
        const cleanCol = col.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
        if (
          cleanCol.includes("tit") || cleanCol.includes("asunto") || cleanCol.includes("queja") ||
          cleanCol.includes("desc") || cleanCol.includes("detall") || cleanCol.includes("motiv") ||
          cleanCol.includes("pac") || cleanCol.includes("nom") || cleanCol.includes("usuar") ||
          cleanCol.includes("cont") || cleanCol.includes("tel") || cleanCol.includes("cel") ||
          cleanCol.includes("prio") || cleanCol.includes("urg") ||
          cleanCol.includes("div") || cleanCol.includes("are") || cleanCol.includes("resp") ||
          cleanCol.includes("insatisfaccion") || cleanCol.includes("dui") || cleanCol.includes("correo") || cleanCol.includes("atencion")
        ) {
          isHeaderActual = true;
        }
      });
    }

    const reallyHasHeader = hasHeader && isHeaderActual && lines.length > 1;
    const rowsToParse = reallyHasHeader ? lines.slice(1) : lines;
    const headerCols = reallyHasHeader ? tempHeaderCols : [];

    // Map column indices dynamically if headers exist
    let insatisfaccionIdx = -1;
    let reporterIdx = -1;
    let duiIdx = -1;
    let telefonoIdx = -1;
    let correoIdx = -1;
    let pacienteIdx = -1;
    let areaIdx = -1;

    let titleIdx = -1;
    let descIdx = -1;
    let patientIdx = -1;
    let contactIdx = -1;
    let priorityIdx = -1;
    let divisionIdx = -1;

    if (reallyHasHeader && headerCols.length > 0) {
      headerCols.forEach((col, idx) => {
        const cleanCol = col.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
        
        // Exact custom Salvadoran columns mapping
        if (cleanCol.includes("insatisfaccion")) {
          insatisfaccionIdx = idx;
        } else if (cleanCol.includes("reporta la queja") || cleanCol.includes("reporta")) {
          reporterIdx = idx;
        } else if (cleanCol.includes("dui")) {
          duiIdx = idx;
        } else if (cleanCol.includes("telefono") || cleanCol === "tel") {
          telefonoIdx = idx;
        } else if (cleanCol.includes("correo") || cleanCol === "email" || cleanCol.includes("mail")) {
          correoIdx = idx;
        } else if (cleanCol.includes("paciente") || cleanCol.includes("usuario")) {
          pacienteIdx = idx;
        } else if (cleanCol.includes("atencion") || cleanCol.includes("area") || cleanCol.includes("servicio") || cleanCol.includes("departamento")) {
          areaIdx = idx;
        }
        
        // Standard fallbacks
        if (cleanCol.includes("tit") || cleanCol.includes("asunto") || cleanCol.includes("queja")) titleIdx = idx;
        else if (cleanCol.includes("desc") || cleanCol.includes("detall") || cleanCol.includes("motiv")) descIdx = idx;
        else if (cleanCol.includes("pac") || cleanCol.includes("nom") || cleanCol.includes("usuar")) {
          if (patientIdx === -1) patientIdx = idx;
        }
        else if (cleanCol.includes("cont") || cleanCol.includes("tel") || cleanCol.includes("cel")) {
          if (contactIdx === -1) contactIdx = idx;
        }
        else if (cleanCol.includes("prio") || cleanCol.includes("urg")) priorityIdx = idx;
        else if (cleanCol.includes("div") || cleanCol.includes("are") || cleanCol.includes("resp")) {
          if (divisionIdx === -1) divisionIdx = idx;
        }
      });
    }

    const newParsed: ParsedRow[] = rowsToParse.map((line) => {
      const cols = parseLine(line, activeDelim);
      
      let title = "";
      let description = "";
      let patientName = "";
      let patientContact = "";
      let priority = Priority.HIGH;
      let divisionId = "sis"; // default fallback is SIS

      // Check if we detected any specific Salvadoran headers
      const hasSalvadoranHeaders = insatisfaccionIdx !== -1 || pacienteIdx !== -1 || areaIdx !== -1 || duiIdx !== -1;

      if (hasSalvadoranHeaders) {
        // Insatisfacción is the main text
        const insatisfaccionText = insatisfaccionIdx !== -1 && cols[insatisfaccionIdx] ? cols[insatisfaccionIdx].trim() : "";
        description = insatisfaccionText;
        
        if (insatisfaccionText) {
          title = insatisfaccionText.length > 55 
            ? insatisfaccionText.slice(0, 52) + "..." 
            : insatisfaccionText;
        } else {
          title = "Queja sin título";
        }

        // Patient name
        const pacienteText = pacienteIdx !== -1 && cols[pacienteIdx] ? cols[pacienteIdx].trim() : "";
        patientName = (!pacienteText || pacienteText.toLowerCase() === "anonymous" || pacienteText.toLowerCase() === "anonimo" || pacienteText.toLowerCase() === "anónimo")
          ? ""
          : pacienteText;

        // Reporter, DUI, Teléfono, Correo
        const reporterText = reporterIdx !== -1 && cols[reporterIdx] ? cols[reporterIdx].trim() : "";
        const duiText = duiIdx !== -1 && cols[duiIdx] ? cols[duiIdx].trim() : "";
        const telText = telefonoIdx !== -1 && cols[telefonoIdx] ? cols[telefonoIdx].trim() : "";
        const mailText = correoIdx !== -1 && cols[correoIdx] ? cols[correoIdx].trim() : "";

        // Construct dynamic Contact string
        const contactParts: string[] = [];
        if (telText) contactParts.push(`Tel: ${telText}`);
        if (mailText) contactParts.push(`Correo: ${mailText}`);
        if (duiText) contactParts.push(`DUI: ${duiText}`);
        if (reporterText && reporterText !== pacienteText) contactParts.push(`Reportó: ${reporterText}`);

        patientContact = contactParts.join(" | ");

        // Priority is fallback to High for custom spreadsheet rows
        priority = Priority.HIGH;

        // Division / Area mapping
        const rawDivision = areaIdx !== -1 && cols[areaIdx] ? cols[areaIdx].trim() : "";
        divisionId = mapDivision(rawDivision);
      } else {
        // Standard Fallback index parsing
        const tIdx = titleIdx !== -1 ? titleIdx : 0;
        const dIdx = descIdx !== -1 ? descIdx : (cols.length > 1 ? 1 : 0);
        const pIdx = patientIdx !== -1 ? patientIdx : (cols.length > 2 ? 2 : -1);
        const cIdx = contactIdx !== -1 ? contactIdx : (cols.length > 3 ? 3 : -1);
        const prIdx = priorityIdx !== -1 ? priorityIdx : (cols.length > 4 ? 4 : -1);
        const divIdx = divisionIdx !== -1 ? divisionIdx : (cols.length > 5 ? 5 : -1);

        title = cols[tIdx] ? cols[tIdx].trim() : "";
        description = cols[dIdx] ? cols[dIdx].trim() : "";
        
        if (title && !description) {
          description = title;
          if (title.length > 55) {
            title = title.slice(0, 52) + "...";
          }
        } else if (!title && description) {
          title = description.slice(0, 52) + (description.length > 52 ? "..." : "");
        }

        const rawPatient = pIdx !== -1 && cols[pIdx] ? cols[pIdx].trim() : "";
        patientName = (!rawPatient || rawPatient.toLowerCase() === "anonymous" || rawPatient.toLowerCase() === "anonimo" || rawPatient.toLowerCase() === "anónimo")
          ? ""
          : rawPatient;

        patientContact = cIdx !== -1 && cols[cIdx] ? cols[cIdx].trim() : "";

        const rawPriority = prIdx !== -1 && cols[prIdx] ? cols[prIdx].trim() : "";
        const cleanPrio = rawPriority.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        if (cleanPrio.includes("alt")) priority = Priority.HIGH;
        else if (cleanPrio.includes("crit") || cleanPrio.includes("urg") || cleanPrio.includes("gra")) priority = Priority.CRITICAL;
        else if (cleanPrio.includes("baj")) priority = Priority.LOW;

        const rawDivision = divIdx !== -1 && cols[divIdx] ? cols[divIdx].trim() : "";
        divisionId = mapDivision(rawDivision);
      }

      // Validations
      const errors: string[] = [];
      if (!title) errors.push("Insatisfacción / Título es obligatorio");
      if (!description) errors.push("Descripción es obligatoria");

      return {
        title,
        description,
        patientName,
        patientContact,
        priority,
        divisionId,
        receptionDate: TODAY,
        isValid: errors.length === 0,
        errors
      };
    });

    setParsedRows(newParsed);
    setImportStats(null);
  };

  // Helper function to split CSV/TSV correctly handling quotes
  const parseLine = (text: string, delim: string): string[] => {
    const result: string[] = [];
    let curVal = "";
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === delim && !inQuotes) {
        result.push(curVal);
        curVal = "";
      } else {
        curVal += char;
      }
    }
    result.push(curVal);
    return result;
  };

  // Import one row sequentially
  const handleImportSingle = (index: number) => {
    const target = parsedRows[index];
    if (!target || !target.isValid) return;

    // Calculate dynamic deadline based on priority (all have 24 hours / 1 day response limit)
    let daysToResolve = 1;

    const deadline = new Date();
    deadline.setDate(deadline.getDate() + daysToResolve);
    const deadlineStr = deadline.toISOString().split("T")[0];

    onAddComplaint({
      title: target.title,
      description: target.description,
      patientName: target.patientName || undefined,
      patientContact: target.patientContact || undefined,
      receptionDate: target.receptionDate,
      deadlineDate: deadlineStr,
      priority: target.priority,
      status: Status.PENDING,
      divisionId: target.divisionId,
      escalationCount: 0,
      isSisBacklog: target.divisionId === "sis",
    });

    // Remove the row from the import table
    const updated = [...parsedRows];
    updated.splice(index, 1);
    setParsedRows(updated);

    // Increment successfully imported statistic
    setImportStats(prev => ({
      success: (prev?.success || 0) + 1,
      failed: prev?.failed || 0
    }));
  };

  // Import all valid rows in bulk
  const handleImportAllValid = () => {
    const validRows = parsedRows.filter(r => r.isValid);
    if (validRows.length === 0) return;

    let successCount = 0;

    validRows.forEach((row) => {
      let daysToResolve = 1; // 24 hours

      const deadline = new Date();
      deadline.setDate(deadline.getDate() + daysToResolve);
      const deadlineStr = deadline.toISOString().split("T")[0];

      onAddComplaint({
        title: row.title,
        description: row.description,
        patientName: row.patientName || undefined,
        patientContact: row.patientContact || undefined,
        receptionDate: row.receptionDate,
        deadlineDate: deadlineStr,
        priority: row.priority,
        status: Status.PENDING,
        divisionId: row.divisionId,
        escalationCount: 0,
        isSisBacklog: row.divisionId === "sis",
      });

      successCount++;
    });

    // Keep only invalid rows
    const invalidRows = parsedRows.filter(r => !r.isValid);
    setParsedRows(invalidRows);

    setImportStats({
      success: successCount,
      failed: invalidRows.length
    });

    if (invalidRows.length === 0 && onImportComplete) {
      setTimeout(() => {
        onImportComplete();
      }, 1500);
    }
  };

  const handleApplyExample = (exampleText: string) => {
    setRawText(exampleText);
    setDelimiter("auto");
    setHasHeader(true);
  };

  const handleUpdateParsedRow = (index: number, field: keyof ParsedRow, value: any) => {
    const updated = [...parsedRows];
    updated[index] = {
      ...updated[index],
      [field]: value
    };

    // Re-validate row
    const errors: string[] = [];
    if (!updated[index].title.trim()) errors.push("Título es obligatorio");
    if (!updated[index].description.trim()) errors.push("Descripción es obligatoria");
    updated[index].isValid = errors.length === 0;
    updated[index].errors = errors;

    setParsedRows(updated);
  };

  return (
    <div className="space-y-6">
      {/* Introduction Card */}
      <div className="bg-gradient-to-r from-blue-800 to-indigo-900 rounded-2xl p-5 md:p-6 text-white shadow-md border border-blue-900/40 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <FileSpreadsheet size={150} />
        </div>
        <div className="max-w-3xl space-y-2.5">
          <div className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-blue-700/65 border border-blue-500/30 text-[10px] font-black uppercase tracking-wider">
            <Sparkles size={11} className="text-yellow-300" />
            <span>Procesamiento de Archivos y Matrices</span>
          </div>
          <h2 className="text-xl md:text-2xl font-black tracking-tight leading-tight">
            Importador de Matrices de Quejas
          </h2>
          <p className="text-xs text-blue-100 font-medium leading-relaxed">
            Pegue sus quejas estructuradas en columnas directamente de Excel, Google Sheets, un archivo CSV, o un reporte de texto. El motor de Inteligencia del Hospital clasificará y ordenará los datos para que pueda registrarlos individualmente "uno a uno" revisándolos previamente, o agregarlos todos en bloque a la base de datos local.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Paste Area and Configuration */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider flex items-center space-x-2">
                <FileText size={15} className="text-blue-600" />
                <span>1. Pegar Matriz de Datos</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowHelp(!showHelp)}
                className="text-slate-400 hover:text-blue-600 transition p-1 rounded-full hover:bg-slate-50 cursor-pointer"
                title="Mostrar Ayuda"
              >
                <HelpCircle size={16} />
              </button>
            </div>

            {showHelp && (
              <div className="bg-blue-50/75 border border-blue-150 p-3 rounded-xl space-y-2.5 animate-in slide-in-from-top-2 duration-200">
                <div className="flex items-center space-x-1.5 text-blue-950 font-black text-[11px] uppercase tracking-wide">
                  <Info size={13} className="text-blue-600" />
                  <span>Columnas de su Matriz</span>
                </div>
                <p className="text-[10px] text-slate-700 font-medium leading-normal">
                  Su matriz debe contener preferiblemente una fila de cabecera con los nombres exactos mostrados en su reporte:
                  <strong className="text-blue-800 font-bold block mt-1">Insatisfacción, Nombre del que reporta la queja, DUI, Teléfono, Correo, NOMBRE DE USUARIO ( PACIENTE), AREA DE ATENCION</strong>
                  El sistema autodetectará el orden y clasificará el departamento y los contactos de forma inteligente.
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => handleApplyExample(exampleHospitalTSV)}
                    className="px-2 py-1 text-[9px] font-bold bg-white text-blue-800 border border-blue-200 rounded-md hover:bg-blue-100 transition cursor-pointer"
                  >
                    Cargar Ejemplo Excel (Hospital)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyExample(exampleHospitalCSV)}
                    className="px-2 py-1 text-[9px] font-bold bg-white text-blue-800 border border-blue-200 rounded-md hover:bg-blue-100 transition cursor-pointer"
                  >
                    Cargar Ejemplo CSV (Hospital)
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Área de Texto</label>
              <textarea
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                rows={10}
                placeholder="Pegue aquí las filas copiadas de su hoja de cálculo o documento de texto..."
                className="w-full p-3 border border-slate-200 rounded-xl text-xs bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 font-mono leading-relaxed"
              ></textarea>
            </div>

            {/* Config options */}
            <div className="grid grid-cols-2 gap-3.5 pt-1">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Separador</label>
                <select
                  value={delimiter}
                  onChange={(e) => setDelimiter(e.target.value as any)}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600"
                >
                  <option value="auto">Auto-detectar</option>
                  <option value="\t">Tabulación (Excel)</option>
                  <option value=",">Coma (,)</option>
                  <option value=";">Punto y coma (;)</option>
                </select>
              </div>

              <div className="flex items-center space-x-2 pt-5">
                <input
                  type="checkbox"
                  id="hasHeader"
                  checked={hasHeader}
                  onChange={(e) => setHasHeader(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500/20 h-4 w-4 cursor-pointer"
                />
                <label htmlFor="hasHeader" className="text-xs font-bold text-slate-700 cursor-pointer">
                  Contiene cabecera
                </label>
              </div>
            </div>

            <button
              type="button"
              onClick={handleParseText}
              disabled={!rawText.trim()}
              className="w-full py-2.5 bg-blue-700 hover:bg-blue-800 text-white rounded-xl text-xs font-bold shadow-xs transition duration-150 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-1.5 cursor-pointer"
            >
              <Clipboard size={14} />
              <span>Analizar Matriz</span>
            </button>
          </div>
        </div>

        {/* Live Preview and Individual Row Processing */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider flex items-center space-x-2">
                  <FileSpreadsheet size={15} className="text-emerald-600" />
                  <span>2. Vista Previa y Registro de Filas ({parsedRows.length})</span>
                </h3>
                <p className="text-[10px] text-slate-500 mt-0.5">Revise y edite la clasificación de cada queja antes de registrarla en la base de datos.</p>
              </div>
              
              {parsedRows.length > 0 && (
                <button
                  type="button"
                  onClick={handleImportAllValid}
                  className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center space-x-1.5 cursor-pointer shrink-0 self-start sm:self-auto"
                >
                  <CheckCircle2 size={13} />
                  <span>Registrar Todos los Válidos</span>
                </button>
              )}
            </div>

            {/* Import Stats Feedback */}
            {importStats && (
              <div className="bg-emerald-50 border border-emerald-150 p-3.5 rounded-xl flex items-center justify-between text-xs text-emerald-950 font-medium">
                <div className="flex items-center space-x-2">
                  <CheckCircle2 size={16} className="text-emerald-600" />
                  <span>
                    Se agregaron con éxito <strong className="font-extrabold">{importStats.success}</strong> quejas al sistema.
                  </span>
                </div>
                {importStats.failed > 0 && (
                  <span className="text-[10px] bg-amber-100 text-amber-900 px-2 py-0.5 rounded-md font-bold">
                    {importStats.failed} pendientes con errores
                  </span>
                )}
              </div>
            )}

            {parsedRows.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-14 text-center border-2 border-dashed border-slate-100 rounded-xl space-y-3 px-4">
                <div className="p-4 bg-slate-50 rounded-2xl text-slate-400">
                  <Clipboard size={32} />
                </div>
                <div className="space-y-1 max-w-sm">
                  <p className="text-xs font-bold text-slate-700">No hay datos analizados aún</p>
                  <p className="text-[10px] text-slate-400 leading-normal">
                    Ingrese o pegue una matriz de quejas a la izquierda y presione "Analizar Matriz" para comenzar el registro individual.
                  </p>
                </div>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      handleApplyExample(exampleHospitalTSV);
                      setShowHelp(true);
                    }}
                    className="px-3 py-1.5 text-[10px] font-bold bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg transition border border-blue-100 cursor-pointer"
                  >
                    Probar con Datos de Demostración
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3 max-h-[550px] overflow-y-auto pr-1">
                {parsedRows.map((row, idx) => (
                  <div 
                    key={idx}
                    className={`p-4 border rounded-xl transition duration-150 relative space-y-3.5 ${
                      row.isValid 
                        ? "bg-white border-slate-200 hover:border-slate-350" 
                        : "bg-rose-50/40 border-rose-150"
                    }`}
                  >
                    {/* Error indicator */}
                    {!row.isValid && (
                      <div className="absolute top-2.5 right-2.5 flex items-center space-x-1 text-rose-700 bg-rose-100/85 px-2 py-0.5 rounded text-[9px] font-bold">
                        <AlertCircle size={10} />
                        <span>Falta Información Obligatoria</span>
                      </div>
                    )}

                    {/* Row Content Fields */}
                    <div className="grid grid-cols-1 md:grid-cols-6 gap-3 pt-1">
                      {/* Title & Description Column */}
                      <div className="md:col-span-3 space-y-2">
                        <div className="space-y-1">
                          <label className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider block">Título</label>
                          <input
                            type="text"
                            value={row.title}
                            onChange={(e) => handleUpdateParsedRow(idx, "title", e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs font-bold border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 bg-slate-50/30"
                            placeholder="Asunto de la queja"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider block">Descripción de la Queja</label>
                          <textarea
                            rows={2}
                            value={row.description}
                            onChange={(e) => handleUpdateParsedRow(idx, "description", e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 bg-slate-50/30 font-medium leading-relaxed"
                            placeholder="Detalle completo..."
                          ></textarea>
                        </div>
                      </div>

                      {/* Patient & Contact Column */}
                      <div className="md:col-span-2 space-y-2">
                        <div className="space-y-1">
                          <label className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider block">Paciente (Opcional)</label>
                          <input
                            type="text"
                            value={row.patientName}
                            onChange={(e) => handleUpdateParsedRow(idx, "patientName", e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 bg-slate-50/30"
                            placeholder="Anónimo / Nombre"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider block">Contacto</label>
                          <input
                            type="text"
                            value={row.patientContact}
                            onChange={(e) => handleUpdateParsedRow(idx, "patientContact", e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 bg-slate-50/30"
                            placeholder="Teléfono o Email"
                          />
                        </div>
                      </div>

                      {/* Priority and Area Assignment Column */}
                      <div className="md:col-span-1 space-y-2">
                        <div className="space-y-1">
                          <label className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider block">Prioridad</label>
                          <select
                            value={row.priority}
                            onChange={(e) => handleUpdateParsedRow(idx, "priority", e.target.value)}
                            className="w-full px-1.5 py-1.5 text-xs font-bold border border-slate-200 rounded-lg focus:outline-none bg-white text-slate-700"
                          >
                            <option value={Priority.LOW}>Baja</option>
                            <option value={Priority.MEDIUM}>Media</option>
                            <option value={Priority.HIGH}>Alta</option>
                            <option value={Priority.CRITICAL}>Crítica</option>
                          </select>
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider block">División Asignada</label>
                          <select
                            value={row.divisionId}
                            onChange={(e) => handleUpdateParsedRow(idx, "divisionId", e.target.value)}
                            className="w-full px-1.5 py-1.5 text-xs font-bold border border-slate-200 rounded-lg focus:outline-none bg-white text-slate-700"
                          >
                            {ORGANIGRAMA.map(div => (
                              <option key={div.id} value={div.id}>{div.name.replace("DIVISIÓN ", "")}</option>
                            ))}
                            <option value="sis">MODO SIS (Por catalogar)</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Footer Actions of row */}
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest bg-slate-100 px-1.5 py-0.5 rounded-sm">
                          Fila #{idx + 1}
                        </span>
                        {row.isValid ? (
                          <span className="text-[10px] text-emerald-700 font-bold flex items-center space-x-1">
                            <CheckCircle2 size={11} className="text-emerald-600" />
                            <span>Válida y lista</span>
                          </span>
                        ) : (
                          <span className="text-[10px] text-rose-700 font-bold">
                            {row.errors.join(", ")}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center space-x-2">
                        <button
                          type="button"
                          onClick={() => {
                            const updated = [...parsedRows];
                            updated.splice(idx, 1);
                            setParsedRows(updated);
                          }}
                          className="p-1.5 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition duration-150 cursor-pointer"
                          title="Eliminar esta fila"
                        >
                          <Trash2 size={13} />
                        </button>
                        <button
                          type="button"
                          disabled={!row.isValid}
                          onClick={() => handleImportSingle(idx)}
                          className="px-2.5 py-1.5 bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white rounded-lg text-[10px] font-black uppercase tracking-wider transition duration-150 flex items-center space-x-1 cursor-pointer"
                        >
                          <span>Registrar Queja</span>
                          <ArrowRight size={10} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        
      </div>
    </div>
  );
}
