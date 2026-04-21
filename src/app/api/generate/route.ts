import OpenAI from "openai";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "OPENAI_API_KEY is missing from .env.local" },
        { status: 500 }
      );
    }

    const client = new OpenAI({ apiKey });

    const body = await req.json();
    const { prompt } = body;

    if (!prompt || typeof prompt !== "string") {
      return NextResponse.json(
        { error: "A valid prompt is required." },
        { status: 400 }
      );
    }

    const response = await client.responses.create({
      model: "gpt-4o-mini",
      input: prompt,
    });

    return NextResponse.json({
      output: response.output_text,
    });
  } catch (error: any) {
    console.error("OpenAI generation error:", error);

    return NextResponse.json(
      {
        error:
          error?.error?.message ||
          error?.message ||
          "Failed to generate content.",
      },
      { status: 500 }
    );
  }
}