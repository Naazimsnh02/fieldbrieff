import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import toolHandler from './routes/tool-handler.js';
import health from './routes/health.js';
import webhook from './routes/webhook.js';
import visionHandler from './routes/vision-handler.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: false })); // Twilio sends form-encoded POSTs

// API routes
app.use('/tool', toolHandler);
app.use('/tool', visionHandler);  // POST /tool/analyze-image — Gemini Vision
app.use('/health', health);
app.use('/webhook', webhook);

// Serve React frontend — built to client/dist by vercel.json buildCommand
const clientDist = join(__dirname, '../client/dist');
if (existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('/{*path}', (req, res) => {
    res.sendFile(join(clientDist, 'index.html'));
  });
}

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`FieldBrieff server running on port ${PORT}`));

export default app;
