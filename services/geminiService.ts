import { GoogleGenAI, Type } from "@google/genai";

// We assume process.env.API_KEY is available as per instructions.
// In a real secure environment, this would be proxied.
const apiKey = process.env.API_KEY || ''; 
const ai = new GoogleGenAI({ apiKey });

const REASONING_MODEL = 'gemini-3-flash-preview';

/**
 * Uses Gemini to analyze a discovered page/endpoint and determine its attack surface.
 */
export const analyzeAttackSurface = async (
  url: string,
  contentSample: string,
  method: string
): Promise<{ riskScore: number; reasoning: string; potentialVulns: string[] }> => {
  if (!apiKey) {
    // Fallback for demo without key
    return {
      riskScore: 50,
      reasoning: "Simulated analysis (API Key missing). Endpoint appears to handle user data.",
      potentialVulns: ["IDOR", "XSS"]
    };
  }

  try {
    const prompt = `
      You are a security engineer analyzing a web application endpoint.
      
      Target: ${method} ${url}
      Content/Context: ${contentSample}

      Analyze this endpoint for potential security risks.
      1. Assign a Risk Score (0-100) based on likelihood of sensitive data exposure or state change.
      2. Provide a brief reasoning.
      3. List 3 potential vulnerability types to test for.

      Return JSON.
    `;

    const response = await ai.models.generateContent({
      model: REASONING_MODEL,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            riskScore: { type: Type.NUMBER },
            reasoning: { type: Type.STRING },
            potentialVulns: { type: Type.ARRAY, items: { type: Type.STRING } }
          }
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from Gemini");
    return JSON.parse(text);

  } catch (error) {
    console.error("Gemini Analysis Failed:", error);
    return {
      riskScore: 0,
      reasoning: "Analysis failed due to API error.",
      potentialVulns: []
    };
  }
};

/**
 * Uses Gemini to generate specific test payloads based on a hypothesis.
 */
export const generateTestPayloads = async (
  endpoint: string,
  hypothesis: string
): Promise<string[]> => {
  if (!apiKey) return ["' OR '1'='1", "<script>alert(1)</script>"];

  try {
    const prompt = `
      You are an authorized penetration tester.
      Target: ${endpoint}
      Hypothesis: ${hypothesis}

      Generate 3 specific, NON-DESTRUCTIVE test payloads or action descriptions to verify this hypothesis.
      Do not generate payloads that cause DOS or data destruction.
      
      Return a JSON array of strings.
    `;

    const response = await ai.models.generateContent({
      model: REASONING_MODEL,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        }
      }
    });

    const text = response.text;
    if (!text) return [];
    return JSON.parse(text);
  } catch (e) {
    console.error(e);
    return ["Standard Test Payload"];
  }
};
