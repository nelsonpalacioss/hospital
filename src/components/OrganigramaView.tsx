import React, { useState } from "react";
import { ORGANIGRAMA, getEscalationPath } from "../data/organigrama";
import { Complaint, Status } from "../types";
import { 
  Network, 
  ChevronRight, 
  ArrowUp, 
  ArrowRight,
  ShieldCheck, 
  Users, 
  Info,
  Clock,
  Building,
  AlertCircle
} from "lucide-react";

interface OrganigramaViewProps {
  complaints: Complaint[];
}

export default function OrganigramaView({ complaints }: OrganigramaViewProps) {
  const [selectedNode, setSelectedNode] = useState<{
    type: "DIVISION" | "DEPT" | "UNIT";
    id: string;
    name: string;
    parent?: string;
  }>({
    type: "DIVISION",
    id: "medica",
    name: "DIVISIÓN MÉDICA",
    parent: "DIRECCIÓN SAN SALVADOR"
  });

  // Calculate statistics for a given division, department, or unit
  const getNodeStats = (type: "DIVISION" | "DEPT" | "UNIT", id: string) => {
    let nodeComplaints = complaints;
    
    if (type === "DIVISION") {
      nodeComplaints = complaints.filter(c => c.divisionId === id);
    } else if (type === "DEPT") {
      nodeComplaints = complaints.filter(c => c.departmentId === id);
    } else if (type === "UNIT") {
      nodeComplaints = complaints.filter(c => c.unitId === id);
    }

    const total = nodeComplaints.length;
    const active = nodeComplaints.filter(
      c => c.status !== Status.RESOLVED && c.status !== Status.DISMISSED
    ).length;
    const resolved = nodeComplaints.filter(c => c.status === Status.RESOLVED).length;
    const escalated = nodeComplaints.filter(c => c.status === Status.ESCALATED).length;

    return { total, active, resolved, escalated };
  };

  const activeStats = getNodeStats(selectedNode.type, selectedNode.id);

  // Authority and Responsibility Officers for simulated realism
  const getEscalationOfficer = (divisionId: string, deptId?: string) => {
    if (divisionId === "direccion") {
      if (deptId === "comites_asesores") return "Dr. Roberto Canales (Presidente de Comités Asesores)";
      if (deptId === "dtic") return "Ing. Carlos Galdámez (Director de DTIC)";
      if (deptId === "epidemiologia") return "Dra. Patricia de la O (Jefa de Epidemiología)";
      if (deptId === "uoc") return "Licda. Beatriz de Rivera (Coordinadora de Calidad / UOC)";
      return "Dr. CESAR EXEQUIEL DELGADO ACOSTA (Director - cesar.delgado@salud.gob.sv) / Dra. GRICEYDA BERENICE MEDRANO Rodríguez (Subdirectora - griceyda.medrano@salud.gob.sv)";
    }
    if (divisionId === "medica") {
      if (deptId === "cirugia") return "Dr. Alejandro Mendoza (Jefe de Cirugía)";
      if (deptId === "pediatria") return "Dra. Rebeca Portillo (Jefa de Pediatría)";
      if (deptId === "gineco_obstetricia") return "Dr. Carlos Santamaría (Jefe de Ginecología)";
      if (deptId === "medicina_interna") return "Dra. Isabel Altamirano (Jefa de Medicina Interna)";
      if (deptId === "consulta_externa") return "Dr. Rafael Alvarado (Coordinador Consulta Externa)";
      return "Dr. César Exequiel Delgado Acosta (Director)";
    }
    if (divisionId === "programas") return "Dra. María Elena Figueroa (Jefa de Programas Especializados)";
    if (divisionId === "enfermeria") return "Sor Margarita de la O (Supervisora General de Enfermería)";
    if (divisionId === "servicios_apoyo") return "Dra. XIOMARA GUADALUPE FIGUEROA DE HERNANDEZ (Jefa de Servicios de Apoyo y Dx - xiomara.figueroa@salud.gob.sv)";
    if (divisionId === "administrativa") {
      if (deptId === "recursos_humanos") return "Lic. Ernesto Valdivieso (Gerente de RRHH)";
      if (deptId === "servicios_generales") return "Ing. Héctor Villeda (Jefe de Servicios Generales)";
      return "Lic. Mario Francisco López (Director Administrativo)";
    }
    return "Oficina de Auditoría del SIS / Dirección General";
  };

  const currentOfficer = getEscalationOfficer(
    selectedNode.type === "DIVISION" ? selectedNode.id : 
    (selectedNode.type === "DEPT" ? ORGANIGRAMA.find(d => d.departments?.some(dept => dept.id === selectedNode.id))?.id || "" : 
    ORGANIGRAMA.find(d => d.units?.some(u => u.id === selectedNode.id) || d.departments?.some(dept => dept.units?.some(u => u.id === selectedNode.id)))?.id || ""),
    selectedNode.type === "DEPT" ? selectedNode.id : undefined
  );

  return (
    <div className="space-y-6">
      {/* Introduction Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl text-slate-850">
          <div className="flex items-center space-x-2 text-blue-700">
            <Network size={20} />
            <h3 className="font-bold text-lg font-sans">Estructura Jerárquica y Flujos de Escalación</h3>
          </div>
          <p className="text-xs text-slate-500">
            Consulte la jerarquía oficial del **Hospital Nacional Zacamil**. Seleccione cualquier División, Departamento o Unidad en el organigrama interactivo para verificar su volumen de quejas, autoridades a cargo de resolverlas y el flujo ascendente de escalación si un plazo se vence.
          </p>
        </div>
        <div className="px-4 py-2 bg-blue-50 text-blue-800 text-xs rounded-lg font-bold border border-blue-100 flex items-center shrink-0">
          <ShieldCheck className="mr-1.5 text-blue-600 animate-pulse" size={16} />
          <span>Esquema de Autoridad Auditado</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Interactive Organigrama Tree Selector */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <h4 className="text-sm font-bold text-slate-750 uppercase tracking-wider border-b border-slate-100 pb-2">
            Organigrama Hospital Nacional Zacamil
          </h4>

          <div className="space-y-3">
            {/* DIRECCIÓN GENERAL */}
            <div className="p-3 bg-slate-800 text-white rounded-xl border border-slate-900 shadow-xs flex items-center justify-between">
              <div>
                <p className="text-[9px] uppercase font-bold tracking-wider text-blue-300">Nivel Máximo</p>
                <h5 className="text-xs font-extrabold">DIRECCIÓN GENERAL (Zacamil)</h5>
              </div>
              <Building size={16} className="text-blue-300" />
            </div>

            {/* DIVISIONS */}
            <div className="space-y-3 pl-3 border-l-2 border-slate-200">
              {ORGANIGRAMA.map(division => {
                const isSelectedDiv = selectedNode.type === "DIVISION" && selectedNode.id === division.id;
                const divStats = getNodeStats("DIVISION", division.id);
                
                return (
                  <div key={division.id} className="space-y-2">
                    {/* Division Row */}
                    <div 
                      onClick={() => setSelectedNode({
                        type: "DIVISION",
                        id: division.id,
                        name: division.name,
                        parent: "DIRECCIÓN GENERAL SAN SALVADOR"
                      })}
                      className={`p-2.5 rounded-lg border text-xs cursor-pointer transition flex items-center justify-between ${
                        isSelectedDiv 
                          ? "bg-blue-700 text-white border-blue-800 shadow-sm" 
                          : "bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-850"
                      }`}
                    >
                      <div className="flex-1 min-w-0">
                        <span className="text-[8px] uppercase tracking-wider opacity-85 font-bold block">División</span>
                        <h6 className="font-bold truncate">{division.name}</h6>
                      </div>

                      {divStats.active > 0 && (
                        <span className={`px-1.5 py-0.5 text-[9px] rounded-full font-mono font-bold ml-2 ${
                          isSelectedDiv ? "bg-white text-blue-900" : "bg-rose-100 text-rose-800"
                        }`}>
                          {divStats.active} act.
                        </span>
                      )}
                    </div>

                    {/* Departments & Direct Units under division */}
                    {isSelectedDiv && (
                      <div className="pl-4 space-y-2.5 border-l-2 border-blue-100 py-1">
                        {/* Nested Departments */}
                        {division.departments && division.departments.map(dept => {
                          const isSelectedDept = selectedNode.type === "DEPT" && selectedNode.id === dept.id;
                          const deptStats = getNodeStats("DEPT", dept.id);
                          
                          return (
                            <div key={dept.id} className="space-y-1.5">
                              <div 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedNode({
                                    type: "DEPT",
                                    id: dept.id,
                                    name: dept.name,
                                    parent: division.name
                                  });
                                }}
                                className={`p-2 rounded-md border text-xs cursor-pointer transition flex items-center justify-between ${
                                  isSelectedDept 
                                    ? "bg-slate-700 text-white border-slate-800" 
                                    : "bg-white border-slate-200 hover:bg-slate-50 text-slate-750"
                                }`}
                              >
                                <div className="truncate">
                                  <span className="text-[7.5px] uppercase block tracking-wider font-semibold opacity-75">Departamento</span>
                                  <span className="font-semibold">{dept.name}</span>
                                </div>
                                {deptStats.active > 0 && (
                                  <span className={`px-1.5 py-0.5 text-[9px] rounded-full font-mono font-bold ${
                                    isSelectedDept ? "bg-white text-slate-800" : "bg-rose-50/65 text-rose-700"
                                  }`}>
                                    {deptStats.active}
                                  </span>
                                )}
                              </div>

                              {/* Nested Units inside Department */}
                              {isSelectedDept && dept.units && (
                                <div className="pl-4 space-y-1.5 border-l-2 border-slate-200 py-1">
                                  {dept.units.map(unit => {
                                    const isSelectedUnit = selectedNode.type === "UNIT" && selectedNode.id === unit.id;
                                    const unitStats = getNodeStats("UNIT", unit.id);
                                    
                                    return (
                                      <div 
                                        key={unit.id}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setSelectedNode({
                                            type: "UNIT",
                                            id: unit.id,
                                            name: unit.name,
                                            parent: dept.name
                                          });
                                        }}
                                        className={`p-1.5 rounded border text-[11px] cursor-pointer transition flex items-center justify-between ${
                                          isSelectedUnit 
                                            ? "bg-indigo-600 text-white border-indigo-700" 
                                            : "bg-slate-50 border-slate-100 hover:bg-indigo-50 text-slate-600"
                                        }`}
                                      >
                                        <span className="truncate">{unit.name}</span>
                                        {unitStats.active > 0 && (
                                          <span className="px-1 text-[9px] font-bold font-mono rounded bg-rose-100 text-rose-800">
                                            {unitStats.active}
                                          </span>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}

                        {/* Direct Units under Division */}
                        {division.units && division.units.map(unit => {
                          const isSelectedUnit = selectedNode.type === "UNIT" && selectedNode.id === unit.id;
                          const unitStats = getNodeStats("UNIT", unit.id);
                          
                          return (
                            <div 
                              key={unit.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedNode({
                                  type: "UNIT",
                                  id: unit.id,
                                  name: unit.name,
                                  parent: division.name
                                });
                              }}
                              className={`p-2 rounded-md border text-xs cursor-pointer transition flex items-center justify-between ${
                                isSelectedUnit 
                                  ? "bg-indigo-600 text-white border-indigo-700" 
                                  : "bg-white border-slate-200 hover:bg-indigo-50 text-slate-700"
                              }`}
                            >
                              <div>
                                <span className="text-[7.5px] uppercase block tracking-wider font-semibold opacity-75">Unidad / Área Directa</span>
                                <span className="font-semibold">{unit.name}</span>
                              </div>
                              {unitStats.active > 0 && (
                                <span className="px-1.5 py-0.5 text-[9px] rounded-full font-mono font-bold bg-rose-100 text-rose-800">
                                  {unitStats.active}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Selected Area Escalation Details panel */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-5 text-slate-800">
            <div className="border-b border-slate-100 pb-3">
              <span className="text-[10px] text-blue-700 font-extrabold uppercase tracking-wider block">Entidad Seleccionada</span>
              <h4 className="text-md font-bold text-slate-900 mt-0.5">{selectedNode.name}</h4>
              <p className="text-xs text-slate-500 mt-1">Dependencia de: {selectedNode.parent}</p>
            </div>

            {/* Escalation Path Widget */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
              <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center">
                <ArrowUp size={14} className="mr-1 text-blue-600" />
                Flujo de Escalamiento Jerárquico
              </h5>
              
              <div className="space-y-4 relative pl-4 text-xs">
                {/* Visual Line */}
                <div className="absolute left-[5px] top-1.5 bottom-1.5 w-0.5 bg-blue-600/25" />

                <div className="relative flex items-start">
                  <div className="absolute -left-[14px] mt-1 w-2.5 h-2.5 rounded-full bg-blue-600" />
                  <div>
                    <p className="font-semibold text-slate-900">{selectedNode.name}</p>
                    <p className="text-[10px] text-slate-500">Nivel de Primera Instancia (Resolución Operativa)</p>
                  </div>
                </div>

                {selectedNode.type === "UNIT" && selectedNode.parent !== "DIVISIÓN MÉDICA" && selectedNode.parent !== "DIVISIÓN DE ENFERMERÍA" && selectedNode.parent !== "DIVISIÓN DE SERVICIOS DIAGNÓSTICOS Y DE APOYO" && selectedNode.parent !== "DIVISIÓN DE PROGRAMAS ESPECIALIZADOS" && selectedNode.parent !== "DIVISIÓN ADMINISTRATIVA" && (
                  <div className="relative flex items-start">
                    <div className="absolute -left-[14px] mt-1 w-2.5 h-2.5 rounded-full bg-blue-600/75" />
                    <div>
                      <p className="font-semibold text-slate-800">{selectedNode.parent}</p>
                      <p className="text-[10px] text-slate-500">Nivel de Departamento (Supervisión Táctica)</p>
                    </div>
                  </div>
                )}

                {/* Division Level */}
                <div className="relative flex items-start">
                  <div className="absolute -left-[14px] mt-1 w-2.5 h-2.5 rounded-full bg-blue-600/55" />
                  <div>
                    <p className="font-semibold text-slate-800">
                      {selectedNode.type === "DIVISION" ? selectedNode.name : 
                       (ORGANIGRAMA.find(d => d.id === selectedNode.id || d.departments?.some(dept => dept.id === selectedNode.id) || d.units?.some(u => u.id === selectedNode.id) || d.departments?.some(dept => dept.units?.some(u => u.id === selectedNode.id)))?.name || "División Coordinadora")}
                    </p>
                    <p className="text-[10px] text-slate-500">División Sectorial (Resolución Directiva)</p>
                  </div>
                </div>

                {/* Dirección General level */}
                <div className="relative flex items-start">
                  <div className="absolute -left-[14px] mt-1 w-2.5 h-2.5 rounded-full bg-slate-800" />
                  <div>
                    <p className="font-bold text-slate-900 uppercase">Dirección General - Hospital Nacional Zacamil</p>
                    <p className="text-[10px] text-rose-600 font-bold">Nivel Máximo de Escalación Institucional</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Active Authority */}
            <div className="space-y-1">
              <span className="text-[10px] text-slate-500 uppercase block font-bold">Autoridad Responsable de Cierre</span>
              <div className="flex items-start space-x-2 bg-blue-50/50 p-2.5 rounded-xl border border-blue-150">
                <Users size={16} className="text-blue-600 shrink-0 mt-0.5" />
                <span className="text-xs font-bold text-blue-950 whitespace-pre-wrap break-words">{currentOfficer}</span>
              </div>
            </div>

            {/* Current Metrics for the Area */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <h5 className="text-xs font-bold text-slate-600 uppercase">Métricas de Control de Quejas</h5>
              <div className="grid grid-cols-2 gap-3 text-center text-xs">
                <div className="p-3 bg-rose-50 rounded-xl border border-rose-100/30">
                  <span className="block text-[10px] text-rose-700 uppercase font-bold">Activas</span>
                  <span className="text-lg font-bold font-mono text-rose-800">{activeStats.active}</span>
                </div>
                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-100/30">
                  <span className="block text-[10px] text-emerald-700 uppercase font-bold">Resueltas</span>
                  <span className="text-lg font-bold font-mono text-emerald-850">{activeStats.resolved}</span>
                </div>
              </div>

              {activeStats.total > 0 ? (
                <div className="space-y-1.5 pt-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500 font-medium">Tasa de Efectividad:</span>
                    <span className="font-bold font-mono text-slate-800">
                      {Math.round((activeStats.resolved / activeStats.total) * 100)}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div 
                      className="bg-emerald-500 h-1.5 rounded-full"
                      style={{ width: `${(activeStats.resolved / activeStats.total) * 100}%` }}
                    />
                  </div>
                </div>
              ) : (
                <p className="text-[11px] text-center text-emerald-600 font-bold py-2.5 bg-emerald-50/40 rounded-xl border border-dashed border-emerald-100">
                  ✅ ¡Sin quejas registradas en esta área!
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
