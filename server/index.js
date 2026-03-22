import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import toolHandler from './routes/tool-handler.js';
import health from './routes/health.js';
import webhook from './routes/webhook.js';

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false })); // Twilio sends form-encoded POSTs

app.use('/tool', toolHandler);
app.use('/health', health);
app.use('/webhook', webhook);

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`FieldBrieff server running on port ${PORT}`));

// Export for Vercel serverless
export default app;
