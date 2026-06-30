import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Clean and validate key
const rawApiKey = process.env.GEMINI_API_KEY;
const apiKey = rawApiKey && rawApiKey.trim() !== "" && rawApiKey !== "MY_GEMINI_API_KEY"
  ? rawApiKey
  : "";

const ai = new GoogleGenAI({
  apiKey: apiKey,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// API endpoint for chat
app.post("/api/chat", async (req, res) => {
  try {
    const { message, systemPrompt } = req.body;
    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: message,
      config: {
        systemInstruction: systemPrompt || "You are a sharp, concise AI productivity coach inside 'Last-Minute Life Saver'.",
        temperature: 0.7,
      }
    });

    res.json({ text: response.text });
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    res.status(500).json({ error: error.message || "Internal server error" });
  }
});

// API endpoint for generating subtasks
app.post("/api/generate-subtasks", async (req, res) => {
  try {
    const { taskName, deadline } = req.body;
    if (!taskName) {
      return res.status(400).json({ error: "taskName is required" });
    }

    const prompt = `Generate a realistic checklist of 4-5 actionable steps to complete the task: "${taskName}" before its deadline: "${deadline || 'today'}".`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: {
            subtasks: {
              type: "ARRAY",
              items: { type: "STRING" },
              description: "Actionable steps to complete the task"
            }
          },
          required: ["subtasks"]
        },
        temperature: 0.3,
      }
    });

    let text = response.text || '{"subtasks":[]}';
    // Remove markdown code blocks if present
    if (text.includes("```")) {
      text = text.replace(/```json/g, "").replace(/```/g, "").trim();
    }
    const data = JSON.parse(text);
    res.json(data);
  } catch (error: any) {
    console.error("Gemini Subtasks Gen Error:", error);
    res.status(500).json({ error: error.message || "Internal server error" });
  }
});

// Serve static files or Vite dev server
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
