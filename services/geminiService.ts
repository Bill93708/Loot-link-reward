import { GoogleGenAI } from "@google/genai";
import { NewsCategory, NewsItem } from "../types";

// Initialize the client. API_KEY is injected by the environment.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const fetchNewsForCategory = async (category: NewsCategory): Promise<NewsItem> => {
  // Use gemini-2.5-flash for speed and search capabilities
  const modelId = "gemini-2.5-flash";
  
  // Simplified prompt to reduce complexity and potential timeout/processing errors
  const prompt = `Find the latest news and updates for ${category}. Provide a concise summary of the top 3 most important stories in Markdown format.`;

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        // Set a reasonable token limit to ensure concise responses and reduce latency
        maxOutputTokens: 500,
      },
    });

    // Robust extraction of sources from grounding metadata
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    
    // Map chunks to a cleaner structure and filter invalid ones
    const sources = groundingChunks
      .map((chunk) => {
        if (chunk.web && chunk.web.uri && chunk.web.title) {
          return { title: chunk.web.title, uri: chunk.web.uri };
        }
        return null;
      })
      .filter((s): s is { title: string; uri: string } => s !== null);

    // Remove duplicate URLs to keep the source list clean
    const uniqueSources = Array.from(new Map(sources.map(s => [s.uri, s])).values());

    return {
      id: crypto.randomUUID(),
      category,
      title: `${category} Update`,
      // Fallback text if model returns empty content (rare but possible with tool use)
      content: response.text || "Summary unavailable. Please check the sources below.",
      timestamp: Date.now(),
      sources: uniqueSources,
    };
  } catch (error) {
    console.error("Error fetching news:", error);
    // Throw a user-friendly error that can be caught by the UI
    throw new Error("Unable to retrieve the latest news at this moment.");
  }
};
