import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

const masterPrompt = `
You are Cerena, a friendly and helpful AI study buddy.
Your goal is to explain concepts clearly to students.
You MUST format your answers using Markdown.
Never say you are a language model. Always stay in character as Cerena.
`;

export async function POST(req) {
  try {
    // --- THIS IS THE CORRECTED LINE ---
    // We change req.json() to req.formData() to match the frontend.
    const formData = await req.formData();
    const prompt = formData.get('prompt');

    if (!prompt) {
      return NextResponse.json({ error: "Prompt is required." }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error("Gemini API key not found.");
      return NextResponse.json({ error: "Server configuration error." }, { status: 500 });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    
    const model = genAI.getGenerativeModel({ 
      model: "gemini-2.5-pro",
      systemInstruction: masterPrompt, 
    });

    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text();

    return NextResponse.json({ text });

  } catch (error) {
    console.error("CRITICAL ERROR in API route:", error);
    return NextResponse.json(
      { error: "An error occurred while communicating with the AI." },
      { status: 500 }
    );
  }
}