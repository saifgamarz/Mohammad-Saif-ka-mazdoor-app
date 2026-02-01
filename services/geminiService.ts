import { GoogleGenAI, Type } from "@google/genai";
import { SKILL_OPTIONS } from "../constants";

// CAUTION: In a production environment, never expose API keys on the client side.
// This is for demonstration in the sandbox environment where backend proxies aren't available.

// Safely retrieve API key to prevent runtime crashes if process is undefined
const getApiKey = () => {
  try {
    return (typeof process !== 'undefined' && process.env) ? process.env.API_KEY : '';
  } catch (e) {
    return '';
  }
};

const apiKey = getApiKey();
// Initialize only if key exists to avoid immediate errors, though GenAI might throw later if used without key
const ai = new GoogleGenAI({ apiKey: apiKey || 'dummy-key' });

export const geminiService = {
  /**
   * Parses natural language job descriptions into structured data.
   */
  parseJobDescription: async (text: string): Promise<{ title: string; skills: string[]; budget: number; description: string; warning?: string }> => {
    // Fix: Check process.env.API_KEY directly
    const key = getApiKey();
    if (!key) {
      console.warn("No API Key provided for Gemini");
      return {
        title: "New Job",
        skills: ["Helper"],
        budget: 500,
        description: text,
        warning: "AI service unavailable (Missing API Key). Please enter details manually."
      };
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `
          Act as an expert job market assistant for India (Mazdooron Ka Dost).
          Analyze the following user request (which may be in Hindi or English): "${text}"

          Rules:
          1. **Title**: Create a professional, concise English title (e.g., "House Demolition & Reconstruction", "Full Home Renovation").
          
          2. **Description**: Write a professional, detailed English description (3-5 sentences). 
             - If the input is in Hindi, translate and expand it.
             - **Structure**: If the job is complex (e.g., "todwakar doosra banwana"), describe the work in phases (e.g., "Phase 1: Demolition, Phase 2: Construction...").
             - Mention the scope of work clearly.

          3. **Skills (Phase-Aware & Strict)**: Select ONLY relevant skills from this list: ${SKILL_OPTIONS.join(', ')}.
             - **Analyze Phases**:
               - *Demolition*: Add 'Mason', 'Helper', 'Cleaner'.
               - *Construction*: Add 'Mason', 'Carpenter'.
               - *Finishing*: Add 'Painter', 'Electrician', 'Plumber'.
             - **Strict Context Filtering**: 
               - If the job is Construction/Renovation, **DO NOT** include 'Gardener' or 'Driver' unless explicitly asked.
               - If the job is Cleaning, **DO NOT** include 'Mason' or 'Carpenter'.
             - Ensure the list covers all phases needed for the job described.

          4. **Budget**: Estimate a realistic **DAILY WAGE (INR)** for the *main* worker required.
             - Unskilled/Helper: ₹500 - ₹700
             - Semi-skilled: ₹700 - ₹1000
             - Skilled (Mason, Carpenter, etc.): ₹1000 - ₹1500
             - Highly Skilled/Head Mason: ₹1500+
             - **CRITICAL**: If the user implies a total project cost (e.g., "5 Lakhs" or "budget 800 for house"), do NOT use that as the daily budget. Convert it to a daily rate for the lead worker (e.g., 1200) and add a warning.

          5. **Warning**: If the request is vague, implies a massive project unsuitable for a simple daily-wage post, or has an unrealistic budget, provide a short warning string (e.g., "This looks like a large project. The estimated budget is for a daily wage worker, not the total project.").

          Return JSON.
        `,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              skills: { type: Type.ARRAY, items: { type: Type.STRING } },
              budget: { type: Type.NUMBER },
              description: { type: Type.STRING },
              warning: { type: Type.STRING, nullable: true },
            },
            required: ["title", "skills", "budget", "description"]
          }
        }
      });
      
      const result = response.text;
      return result ? JSON.parse(result) : {
        title: "New Job",
        skills: ["Helper"],
        budget: 500,
        description: text
      };
    } catch (error) {
      console.error("Gemini parse error:", error);
      return {
         title: "General Labor",
         skills: ["Helper"],
         budget: 500,
         description: text
      };
    }
  },

  /**
   * Suggests skills based on a worker's bio/speech text.
   */
  suggestSkills: async (text: string): Promise<string[]> => {
    // Fix: Check process.env.API_KEY directly
    const key = getApiKey();
    if (!key) return ["Helper"];

    try {
       const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Extract a list of vocational skills from this text (e.g. plumbing, driving, cooking): "${text}"`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          }
        }
      });
      return response.text ? JSON.parse(response.text) : ["Helper"];
    } catch (e) {
      return ["Helper"];
    }
  }
};