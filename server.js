import express from 'express';
import cors from 'cors';
import { createServer as createViteServer } from 'vite';
import OpenAI from 'openai';
import fs from 'fs';
import yaml from 'js-yaml';
import os from 'os';
import path from 'path';

// Load GenSpark LLM config
const configPath = path.join(os.homedir(), '.genspark_llm.yaml');
let llmConfig = null;
if (fs.existsSync(configPath)) {
  const fileContents = fs.readFileSync(configPath, 'utf8');
  llmConfig = yaml.load(fileContents);
}

const openai = new OpenAI({
  apiKey: llmConfig?.openai?.api_key || process.env.OPENAI_API_KEY,
  baseURL: llmConfig?.openai?.base_url || process.env.OPENAI_BASE_URL,
});

const app = express();
app.use(cors());
app.use(express.json());

// POST /api/translate — proxy to GenSpark LLM
app.post('/api/translate', async (req, res) => {
  const { prompt } = req.body;
  if (!prompt) return res.status(400).json({ error: 'Missing prompt' });

  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-5',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 1500,
    });

    const text = completion.choices[0]?.message?.content || '';
    res.json({ text });
  } catch (err) {
    console.error('LLM error:', err?.message || err);
    res.status(500).json({ error: 'Translation service error' });
  }
});

// Vite dev middleware
const vite = await createViteServer({
  configFile: path.resolve(process.cwd(), 'vite.config.js'),
  server: {
    middlewareMode: true,
    hmr: { port: 24680 },
  },
  appType: 'spa',
});
app.use(vite.middlewares);

const PORT = process.env.PORT || 5173;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🎭 Little Theater Translator running on http://0.0.0.0:${PORT}`);
});
