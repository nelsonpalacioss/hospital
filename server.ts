import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

// Body parser
app.use(express.json({ limit: "15mb" }));
app.use(express.urlencoded({ limit: "15mb", extended: true }));

// Lazy initializer for Gemini SDK
let aiClient: GoogleGenAI | null = null;

function getGeminiClient() {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("La clave GEMINI_API_KEY no está configurada. Por favor, agréguela en el panel de Configuración > Secretos.");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// API endpoint for analyzing a complaint (text or file content)
app.post("/api/analyze-complaint", async (req, res) => {
  try {
    const { text, fileContent, fileName, mimeType } = req.body;
    
    if (!text && !fileContent) {
      return res.status(400).json({ error: "Debe proporcionar texto o un archivo para analizar." });
    }

    const ai = getGeminiClient();

    // Prepare contents
    const contents: any[] = [];
    
    // System instruction to guide Gemini on standard Hospital Nacional Zacamil classifications
    const systemInstruction = `
Eres un asistente experto en calidad hospitalaria del Hospital Nacional Zacamil en El Salvador.
Tu tarea es analizar un documento, correo electrónico, carta o transcripción de queja/inconformidad de un paciente y extraer de forma estructurada los campos requeridos en ESPAÑOL.

Estructura de áreas del hospital a clasificar:
1. "medica" (División Médica):
   - Departamentos: "cirugia" (unidades: "ortopedia", "pie_diabetico"), "pediatria", "gineco_obstetricia" (unidades: "neonatologia"), "medicina_interna" (unidades: "clinica_integral"), "consulta_externa" (unidades: "salud_mental")
   - Unidades directas: "emergencia" (Unidad de Emergencia Médico Quirúrgica), "uci" (Unidad de Cuidados Intensivos)
2. "programas" (División de Programas Especializados):
   - Unidades: "oftalmologia", "radioterapia", "dermatologia", "centro_quirurgico", "dolor_cronico", "endoscopia", "cardiometabolica", "unidad_renal"
3. "enfermeria" (División de Enfermería):
   - Unidades: "enfermeria_general", "enfermeria_hosp", "enfermeria_quir"
4. "servicios_apoyo" (División de Servicios Diagnósticos y de Apoyo):
   - Unidades: "anatomia_patologica", "imagenologia", "laboratorio_clinico", "trabajo_social", "nutricion", "farmacia", "almacen_medicamentos", "fisioterapia", "terapia_respiratoria", "banco_sangre"
5. "administrativa" (División Administrativa):
   - Departamentos: "recursos_humanos", "servicios_generales"
   - Unidades: "conservacion_mantenimiento", "activo_fijo", "almacen_general", "gestion_ambiental"
6. "sis" (Bandeja sin catalogar):
   - Si no puedes determinar el área o es muy general, usa divisionId: "sis", unitId: "pend_sis", isSisBacklog: true.

Reglas de Prioridad:
- "Crítica": Negligencia médica grave, riesgo de muerte, falta de insumos de soporte vital, maltrato físico directo.
- "Alta": Retraso severo en cirugías, falta de medicamentos críticos para enfermedades crónicas, errores de diagnóstico significativos.
- "Media": Mal trato verbal, tiempos de espera prolongados en consulta externa, problemas menores con citas médicas.
- "Baja": Incomodidades menores de infraestructura (aire acondicionado, televisión, comida fría) que no afecten directamente el tratamiento médico.

Traduce cualquier información extraída para los campos 'title' y 'description' al ESPAÑOL.
    `;

    let promptText = "Analiza la siguiente queja hospitalaria y clasifícala:";
    if (text) {
      promptText += `\n\nTexto de la Queja:\n${text}`;
    }

    if (fileContent && mimeType) {
      // Inline file handling (can handle images, txt, pdfs base64)
      contents.push({
        inlineData: {
          mimeType: mimeType,
          data: fileContent
        }
      });
    }

    contents.push(promptText);

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contents,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { 
              type: Type.STRING, 
              description: "Título resumido, formal y conciso en español de la queja (máximo 8 palabras)." 
            },
            description: { 
              type: Type.STRING, 
              description: "Descripción detallada y resumida en español de los hechos ocurridos en la queja." 
            },
            patientName: { 
              type: Type.STRING, 
              description: "Nombre completo del paciente afectado si se menciona. Si no se menciona o no se identifica, colocar obligatoriamente 'Anónimo'." 
            },
            patientContact: { 
              type: Type.STRING, 
              description: "Teléfono, correo electrónico u otra forma de contacto del paciente si se menciona en el texto. En caso contrario, dejarlo vacío." 
            },
            complainantName: {
              type: Type.STRING,
              description: "Nombre completo de la persona que interpone la queja (denunciante) si se especifica y es diferente al paciente. En caso contrario o si es anónimo, dejar vacío."
            },
            complainantContact: {
              type: Type.STRING,
              description: "Teléfono o correo de la persona que interpone la queja si se menciona."
            },
            complainantRelation: {
              type: Type.STRING,
              description: "Relación de la persona que pone la queja con el paciente. Ejemplos: 'Mismo Paciente', 'Familiar Directo', 'Representante Legal', 'Testigo / Tercero', 'Otro'."
            },
            complainantDui: {
              type: Type.STRING,
              description: "El Documento Único de Identidad (DUI) de la persona que pone la queja si se menciona en el texto (ejemplo: 12345678-9). En caso contrario, dejar vacío."
            },
            priority: { 
              type: Type.STRING, 
              description: "Prioridad calculada. Debe ser exactamente uno de los siguientes: 'Baja', 'Media', 'Alta', 'Crítica'." 
            },
            divisionId: { 
              type: Type.STRING, 
              description: "Identificador de la división responsable. Debe ser exactamente uno de: 'medica', 'programas', 'enfermeria', 'servicios_apoyo', 'administrativa', 'sis'." 
            },
            departmentId: { 
              type: Type.STRING, 
              description: "Identificador del departamento si corresponde a División Médica o Administrativa (cirugia, pediatria, gineco_obstetricia, medicina_interna, consulta_externa, recursos_humanos, servicios_generales) o null." 
            },
            unitId: { 
              type: Type.STRING, 
              description: "Identificador de la unidad específica (ej. emergencia, uci, farmacia, neonatologia, etc.) o null si no se especifica." 
            },
            isSisBacklog: { 
              type: Type.BOOLEAN, 
              description: "Indica si la queja no está clara sobre su área de asignación y debe ir a la bandeja de entrada SIS." 
            },
            sisNotes: { 
              type: Type.STRING, 
              description: "Notas de análisis generadas por la IA explicando por qué se clasificó de esta manera (ej. 'Involucra un trato irrespetuoso del personal de farmacia al entregar medicamentos crónicos')." 
            }
          },
          required: ["title", "description", "patientName", "priority", "divisionId", "isSisBacklog"]
        }
      }
    });

    const resultText = response.text;
    if (!resultText) {
      throw new Error("No se pudo obtener una clasificación del modelo Gemini.");
    }

    const classification = JSON.parse(resultText);
    res.json(classification);
  } catch (error: any) {
    console.error("Error en /api/analyze-complaint:", error);
    res.status(500).json({ error: error.message || "Error interno al analizar la queja con inteligencia artificial." });
  }
});

// Setup Vite or Static serve
const startViteAndListen = async () => {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    // Serve index.html for SPA router on wildcard matches
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Zacamil SIS Server] Ejecutándose en puerto ${PORT}`);
  });
};

startViteAndListen().catch((err) => {
  console.error("Fallo al arrancar el servidor Express:", err);
});
