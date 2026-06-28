import { HospitalDivision } from "../types";

export const ORGANIGRAMA: HospitalDivision[] = [
  {
    id: "direccion",
    name: "DIRECCIÓN Y SUBDIRECCIÓN",
    departments: [
      {
        id: "comites_asesores",
        name: "Comités Asesores",
        units: [
          { id: "consejo_estrategico", name: "Consejo Estratégico de Gestión" },
          { id: "consejo_academico", name: "Consejo Académico" }
        ]
      },
      {
        id: "dtic",
        name: "Dirección de Tecnologías de la Información y Comunicación",
        units: [
          { id: "soporte_descentralizado", name: "Sección de Soporte Descentralizado" }
        ]
      },
      {
        id: "epidemiologia",
        name: "Departamento de Epidemiología",
        units: [
          { id: "iaas", name: "Área de Infecciones Asociadas a Atención Sanitaria" },
          { id: "estadistica_documentos", name: "Unidad de Estadística y Documentos Médicos" }
        ]
      },
      {
        id: "uoc",
        name: "Unidad Organizativa de la Calidad (UOC)",
        units: [
          { id: "comites_apoyo", name: "Comités de Apoyo" },
          { id: "derecho_salud", name: "Oficina por el Derecho a la Salud" }
        ]
      }
    ],
    units: [
      { id: "dir_sub", name: "Dirección / Subdirección General" },
      { id: "planificacion", name: "Unidad de Planificación" },
      { id: "ufi", name: "Unidad Financiera Institucional (UFI)" },
      { id: "auditoria_interna", name: "Unidad de Auditoría Interna" },
      { id: "asesoria_juridica", name: "Unidad de Asesoría Jurídica" },
      { id: "cumplimiento", name: "Unidad de Cumplimiento" },
      { id: "antisoborno", name: "Función Antisoborno" },
      { id: "udp", name: "Unidad de Desarrollo Profesional (UDP)" },
      { id: "proyectos_hospitalarios", name: "Unidad de Gestión Estratégica de Proyectos Hospitalarios" },
      { id: "bienestar_magisterial", name: "Unidad de Prestaciones Médicas por Convenios / Bienestar Magisterial" },
      { id: "gestora_medicamentos", name: "Unidad Gestora de Medicamentos e Insumos Médicos" },
      { id: "ucp", name: "Unidad de Compras Públicas (UCP)" }
    ]
  },
  {
    id: "medica",
    name: "DIVISIÓN MÉDICA",
    departments: [
      {
        id: "cirugia",
        name: "Departamento de Cirugía",
        units: [
          { id: "ortopedia", name: "Unidad de Ortopedia y Traumatología" },
          { id: "pie_diabetico", name: "Unidad de Pie Diabético" }
        ]
      },
      {
        id: "pediatria",
        name: "Departamento Pediatría"
      },
      {
        id: "gineco_obstetricia",
        name: "Departamento de Gineco-Obstetricia",
        units: [
          { id: "neonatologia", name: "Unidad de Neonatología" }
        ]
      },
      {
        id: "medicina_interna",
        name: "Departamento de Medicina Interna",
        units: [
          { id: "clinica_integral", name: "Clínica Integral" }
        ]
      },
      {
        id: "consulta_externa",
        name: "Departamento de Consulta Externa",
        units: [
          { id: "salud_mental", name: "Unidad de Atención a Víctimas de Violencia y Salud Mental" }
        ]
      }
    ],
    units: [
      { id: "emergencia", name: "Unidad de Emergencia Médico Quirúrgica" },
      { id: "uci", name: "Unidad de Cuidados Intensivos (UCI)" }
    ]
  },
  {
    id: "programas",
    name: "DIVISIÓN DE PROGRAMAS ESPECIALIZADOS",
    units: [
      { id: "oftalmologia", name: "Centro Oftalmológico" },
      { id: "radioterapia", name: "Centro Nacional de Radioterapia" },
      { id: "dermatologia", name: "Centro Dermatológico" },
      { id: "centro_quirurgico", name: "Centro Quirúrgico" },
      { id: "dolor_cronico", name: "Unidad de Dolor Crónico y Cuidados Paliativos" },
      { id: "endoscopia", name: "Centro de Endoscopía Diagnóstica y Terapéutica" },
      { id: "cardiometabolica", name: "Unidad Cardiometabólica" },
      { id: "unidad_renal", name: "Unidad Renal" }
    ]
  },
  {
    id: "enfermeria",
    name: "DIVISIÓN DE ENFERMERÍA",
    units: [
      { id: "enfermeria_general", name: "Servicio de Enfermería General" },
      { id: "enfermeria_hosp", name: "Enfermería de Hospitalización" },
      { id: "enfermeria_quir", name: "Enfermería Quirúrgica" }
    ]
  },
  {
    id: "servicios_apoyo",
    name: "DIVISIÓN DE SERVICIOS DIAGNÓSTICOS Y DE APOYO",
    units: [
      { id: "anatomia_patologica", name: "Unidad de Anatomía Patológica" },
      { id: "imagenologia", name: "Unidad de Imagenología" },
      { id: "laboratorio_clinico", name: "Unidad de Laboratorio Clínico" },
      { id: "trabajo_social", name: "Unidad de Trabajo Social" },
      { id: "nutricion", name: "Unidad de Nutrición" },
      { 
        id: "farmacia", 
        name: "Unidad de Farmacia",
        // Almacén de medicamentos is represented as a subcomponent or detail
      },
      { id: "almacen_medicamentos", name: "Almacén de Medicamentos" },
      { id: "fisioterapia", name: "Área de Fisioterapia" },
      { id: "terapia_respiratoria", name: "Área de Terapia Respiratoria" },
      { id: "banco_sangre", name: "Unidad de Banco de Sangre" }
    ]
  },
  {
    id: "administrativa",
    name: "DIVISIÓN ADMINISTRATIVA",
    departments: [
      {
        id: "recursos_humanos",
        name: "Departamento de Recursos Humanos"
      },
      {
        id: "servicios_generales",
        name: "Departamento de Servicios Generales"
      }
    ],
    units: [
      { id: "conservacion_mantenimiento", name: "Unidad de Conservación y Mantenimiento" },
      { id: "activo_fijo", name: "Unidad de Activo Fijo" },
      { id: "almacen_general", name: "Almacén General" },
      { id: "gestion_ambiental", name: "Área de Gestión Ambiental" }
    ]
  },
  {
    id: "sis",
    name: "SIN CLASIFICAR / SIS",
    description: "Quejas ingresadas en el Sistema de Información de Salud pendientes de asignación de área responsable.",
    units: [
      { id: "pend_sis", name: "Bandeja de Entrada SIS (Pendiente de Catalogar)" }
    ]
  },
  {
    id: "no_definida",
    name: "DIVISIÓN NO DEFINIDA",
    description: "Quejas donde no se especifica o define una división responsable directa en el momento del registro o se encuentra en investigación.",
    units: [
      { id: "sin_especificar", name: "Área Sin Especificar" }
    ]
  }
];

export function getAreaFullName(divisionId: string, departmentId?: string, unitId?: string): string {
  if (divisionId === "sis") {
    return "SIS - Pendiente de Clasificar";
  }
  if (divisionId === "no_definida") {
    return "División No Definida / Sin Especificar";
  }
  
  const division = ORGANIGRAMA.find(d => d.id === divisionId);
  if (!division) return "Área Desconocida";
  
  let parts: string[] = [division.name];
  
  if (departmentId) {
    const dept = division.departments?.find(d => d.id === departmentId);
    if (dept) {
      parts.push(dept.name);
    }
  }
  
  if (unitId) {
    // Check if unit is nested in department
    if (departmentId) {
      const dept = division.departments?.find(d => d.id === departmentId);
      const unit = dept?.units?.find(u => u.id === unitId);
      if (unit) {
        parts.push(unit.name);
      }
    } else {
      // Check direct unit
      const unit = division.units?.find(u => u.id === unitId);
      if (unit) {
        parts.push(unit.name);
      }
    }
  }
  
  return parts.reverse().join(" | ");
}

export function getEscalationPath(divisionId: string, departmentId?: string, unitId?: string): string[] {
  const path: string[] = [];
  const division = ORGANIGRAMA.find(d => d.id === divisionId);
  if (!division) return ["Dirección Hospital Nacional Zacamil"];
  
  if (unitId) {
    if (departmentId) {
      const dept = division.departments?.find(d => d.id === departmentId);
      const unit = dept?.units?.find(u => u.id === unitId);
      if (unit) path.push(unit.name);
    } else {
      const unit = division.units?.find(u => u.id === unitId);
      if (unit) path.push(unit.name);
    }
  }
  
  if (departmentId) {
    const dept = division.departments?.find(d => d.id === departmentId);
    if (dept) path.push(dept.name);
  }
  
  path.push(division.name);
  path.push("DIRECCIÓN HOSPITAL NACIONAL ZACAMIL (Dirección General)");
  
  return path;
}
