import { Router } from 'express';
import { GoogleGenerativeAI } from '@google/generative-ai';

const router = Router();

// Field-tech-optimized prompt: identifies what a field worker sees
const VISION_PROMPT = `You are an expert field technician assistant. A field worker is pointing their 
camera at equipment on a job site. Analyze the image carefully and provide:

1. WHAT YOU SEE: Identify the main component(s) — panel type, junction box, pipe material/size, 
   breaker ratings, wire gauges, labels, nameplates, or any visible specs.
2. KEY DETAILS: Specific technical data visible (brand, model, amperage, voltage, pressure rating, 
   pipe diameter, wire color codes, conduit size, etc.)
3. FIELD QUESTION CONTEXT: Summarize in one sentence what trade question a technician 
   would likely ask about this.

Be concise, technical, and specific. If you cannot identify something, say so clearly.
Format: plain text, no markdown headers.`;

/**
 * POST /tool/analyze-image
 * Body: { imageBase64: string, mimeType?: string }
 * Returns: { description: string, elapsed_ms: number }
 */
router.post('/analyze-image', async (req, res) => {
  const startTime = Date.now();

  const { imageBase64, mimeType = 'image/jpeg' } = req.body;

  if (!imageBase64) {
    return res.status(400).json({ error: 'imageBase64 is required' });
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({ error: 'GEMINI_API_KEY not configured' });
  }

  try {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash-lite' });

    const result = await model.generateContent([
      {
        inlineData: {
          data: imageBase64,
          mimeType,
        },
      },
      VISION_PROMPT,
    ]);

    const description = result.response.text();
    const elapsed = Date.now() - startTime;

    console.log(`[Vision] Analyzed image in ${elapsed}ms`);
    console.log(`[Vision] Result preview: "${description.slice(0, 120)}..."`);

    res.json({ description, elapsed_ms: elapsed });

  } catch (err) {
    console.error('[Vision] Gemini error:', err.message);
    res.status(500).json({
      error: 'Image analysis failed',
      detail: err.message,
    });
  }
});

export default router;
