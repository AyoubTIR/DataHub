import { GoogleGenerativeAI } from "@google/generative-ai";

// Alias "latest" plutôt qu'une version datée (ex: gemini-2.0-flash) : ces
// dernières se sont révélées dépréciées / à quota 0 pour les nouveaux comptes.
const MODEL_NAME = "gemini-flash-latest";

let model;

function getModel() {
  if (!model) {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    model = genAI.getGenerativeModel({ model: MODEL_NAME });
  }
  return model;
}

function buildPrompt(stats) {
  return `Tu es un assistant qui explique en langage clair, à un utilisateur non technique, le résultat de l'analyse statistique d'un dataset.

Voici les statistiques calculées (format JSON) :
${JSON.stringify(stats, null, 2)}

Rédige une explication en français, concise (5 à 8 phrases), qui résume :
- la qualité globale des données (valeurs manquantes, doublons)
- les tendances des distributions
- les corrélations notables
- les anomalies détectées et ce qu'elles pourraient signifier

N'utilise pas de jargon statistique sans l'expliquer brièvement.`;
}

export async function explainStats(stats) {
  const result = await getModel().generateContent(buildPrompt(stats));
  return result.response.text().trim();
}
