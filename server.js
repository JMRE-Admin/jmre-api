require('dotenv').config();

const express = require('express');
const path = require('path');
const cors = require('cors');
const { Resend } = require('resend');

const app = express();
const PORT = process.env.PORT || 3000;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const RESEND_API_KEY = process.env.RESEND_API_KEY;

// Initialize Resend Client
const resend = new Resend(RESEND_API_KEY);

if (!GEMINI_API_KEY) {
  console.warn('⚠️  WARNING: GEMINI_API_KEY is not set in .env');
}

if (!RESEND_API_KEY) {
  console.warn('⚠️  WARNING: RESEND_API_KEY is not set in .env');
}

app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Standard Gemini models array
const GEMINI_MODELS = [
  'gemini-3.6-flash',
  'gemini-3.5-flash',
  'gemini-3.1-pro-preview'
];

const geminiUrl = (model) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function callGeminiWithRetry(model, promptText, retries = 2) {
  for (let i = 0; i <= retries; i++) {
    const response = await fetch(geminiUrl(model), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: promptText }] }]
      })
    });

    if ((response.status === 503 || response.status === 429) && i < retries) {
      console.warn(`Model ${model} returned ${response.status}. Retrying in 1s...`);
      await sleep(1000);
      continue;
    }

    return response;
  }
}

// POST /api/generate
app.post('/api/generate', async (req, res) => {
  if (!GEMINI_API_KEY) {
    return res.status(500).json({ error: 'Server is missing GEMINI_API_KEY.' });
  }

  const prompt = req.body && req.body.prompt;
  if (!prompt || typeof prompt !== 'string') {
    return res.status(400).json({ error: 'Request body must include a "prompt" string.' });
  }

  let lastErrorStatus = 500;
  let lastErrorMessage = 'All fallback models failed.';

  for (const model of GEMINI_MODELS) {
    try {
      console.log(`Attempting generation with model: ${model}`);
      const response = await callGeminiWithRetry(model, prompt);

      if (response.status === 503 || response.status === 429) {
        lastErrorStatus = response.status;
        lastErrorMessage = `Model ${model} unavailable (${response.status})`;
        continue;
      }

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        lastErrorStatus = response.status;
        lastErrorMessage = (errData.error && errData.error.message) || `Gemini API error: ${response.status}`;
        console.warn(`Model ${model} failed: ${lastErrorMessage}`);
        continue;
      }

      const data = await response.json();
      const text =
        data.candidates &&
        data.candidates[0] &&
        data.candidates[0].content &&
        data.candidates[0].content.parts &&
        data.candidates[0].content.parts[0] &&
        data.candidates[0].content.parts[0].text;

      if (!text) {
        lastErrorStatus = 502;
        lastErrorMessage = `Model ${model} returned no usable content.`;
        continue;
      }

      return res.json({ text });

    } catch (err) {
      console.error(`Request with model ${model} failed:`, err);
      lastErrorMessage = err.message;
    }
  }

  return res.status(lastErrorStatus).json({ error: `Generation failed: ${lastErrorMessage}` });
});

// POST /api/send-email
app.post('/api/send-email', async (req, res) => {
  console.log('--- Incoming Email Request ---');
  console.log('Full Request Body:', req.body);

  const body = req.body || {};
  // Added body.toEmail to capture your frontend's property
  const email = body.email || body.toEmail || body.recipient || body.to || body.userEmail;
  const name = body.name || body.userName || body.fullName;
  const content = body.content || body.text || body.matrix;

  console.log('Parsed Recipient Email:', email);

  if (!RESEND_API_KEY) {
    console.error('Error: RESEND_API_KEY is missing in .env');
    return res.status(500).json({ error: 'Server missing RESEND_API_KEY.' });
  }

  if (!email) {
    console.error('Validation Error: No email property found in request body.');
    return res.status(400).json({ error: 'Recipient email address is required.' });
  }

  try {
    const { data, error } = await resend.emails.send({
      from: 'JM Real Estate Photos <info@jmrealestatephotos.com>',
      to: [email],
      subject: 'Your Generated Content Matrix',
      // Direct rendering of content HTML string instead of <pre> tag
      html: `
        <h2>Hello ${name || 'Valued User'},</h2>
        <p>Here is your generated content matrix:</p>
        <div style="background: #111; color: #fff; padding: 20px; border-radius: 8px;">
          ${content || '<p>No content generated.</p>'}
        </div>
      `
    });

    if (error) {
      console.error('Resend API Error:', error);
      return res.status(400).json({ error: error.message });
    }

    console.log('Email sent successfully:', data);
    return res.json({ success: true, data });
  } catch (err) {
    console.error('Server Email Exception:', err);
    return res.status(500).json({ error: err.message || 'Internal server error.' });
  }
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running!' });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});