import express, { Request, Response } from "express";
import cors from "cors";
import multer from "multer";
import dotenv from "dotenv";
import OpenAI from "openai";
import fs from "fs";

dotenv.config();

const app = express();
const port = 4000;

app.use(cors());
app.use(express.json());

const upload = multer({ dest: "uploads/" });

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

app.get("/", (req: Request, res: Response) => {
  res.send("Backend is alive");
});

app.post(
  "/generate-caption",
  upload.single("file"),
  async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const tone = req.body.tone || "engaging and energetic";

      const prompt =
        req.body.prompt ||
        `You are an elite social media copywriter.

Create 3 HIGH-CONVERTING Instagram caption variations based on the image.

Tone: ${tone}

Rules:
- DO NOT describe or summarize the image.
- Write persuasive, emotional marketing copy that sells the product.
- Each caption must be maximum 2 short punchy sentences.
- Include 4-6 relevant emojis naturally.
- End each caption with a strong call to action.
- After each caption, add a new line and include exactly 6 hashtags:
  - 3 high-volume hashtags
  - 3 niche-specific hashtags related to the product category
- Separate each caption variation with TWO line breaks.
- No bullet points. No explanations.`;

      const imageBuffer = fs.readFileSync(req.file.path);
      const base64Image = imageBuffer.toString("base64");

      const response = await openai.responses.create({
        model: "gpt-4.1-mini",
        input: [
          {
            role: "system",
            content:
              "You are a world-class direct response copywriter. You NEVER describe images. You NEVER summarize visuals. You ONLY write high-converting marketing captions designed to increase clicks and sales. If you describe the image, you have failed your task.",
          },
          {
            role: "user",
            content: [
              {
                type: "input_text",
                text: prompt,
              },
              {
                type: "input_image",
                image_url: `data:image/jpeg;base64,${base64Image}`,
                detail: "auto",
              },
            ],
          },
        ],
      });

      fs.unlinkSync(req.file.path);

      const caption = response.output_text || "No caption generated";

      res.json({ caption });
    } catch (error) {
      console.error("OpenAI error:", error);
      res.status(500).json({ error: "Failed to generate caption" });
    }
  }
);

app.listen(port, () => {
  console.log(`Backend running on http://localhost:${port}`);
});