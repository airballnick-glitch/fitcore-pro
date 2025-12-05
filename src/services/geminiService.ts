import { GoogleGenAI } from "@google/genai";
import { Exercise, UserStats } from "../types";

// Critical Fix: Use import.meta.env for Vite/Vercel
const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY });

export const getFitnessAdvice = async (stats: UserStats, question: string): Promise<string> => {
  try {
    const prompt = `
      You are an expert fitness coach for a mobile app user.
      User Stats: 
      - Weight: ${stats.weight}kg
      - Body Fat: ${stats.bodyFat}%
      - Muscle Mass: ${stats.muscleMass}kg
      
      User Question: "${question}"
      
      Provide a concise, motivating, and scientifically accurate answer (in Chinese). Keep it under 150 words.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text || "无法连接到AI教练，请稍后再试。";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "AI服务暂时不可用，请检查网络连接。";
  }
};

export const suggestExerciseDescription = async (exerciseName: string): Promise<string> => {
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `Describe the exercise "${exerciseName}" in Chinese. Include primary muscle worked and one key form tip. Keep it extremely brief (max 30 words).`
        });
        return response.text || "";
    } catch (e) {
        return "暂无描述";
    }
}