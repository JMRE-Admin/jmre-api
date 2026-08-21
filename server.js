require('dotenv').config();

const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const { Resend } = require('resend');
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

const app = express();

// Enable Trust Proxy for Render
app.set('trust proxy', 1);

// SECURITY MIDDLEWARE
// Configured Helmet to allow framing on your WordPress site
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        ...helmet.contentSecurityPolicy.getDefaultDirectives(),
        "frame-ancestors": [
          "'self'",
          "https://jmrealestatephotos.com",
          "https://www.jmrealestatephotos.com",
          "http://jmrealestatephotos.com",
          "http://www.jmrealestatephotos.com"
        ]
      }
    },
    xFrameOptions: false
  })
);

// Restrict CORS strictly to your domain(s), Render app, and local testing
const allowedOrigins = [
  'https://jmrealestatephotos.com',
  'https://www.jmrealestatephotos.com',
  'http://jmrealestatephotos.com',
  'http://www.jmrealestatephotos.com',
  'https://jmre-api.onrender.com',
  'http://localhost:3000',
  'http://localhost:5000'
];

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like Postman, curl, or server-side calls)
    if (!origin) return callback(null, true);

    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      // Print the exact blocked origin to Render logs for instant debugging
      console.warn(`❌ CORS Blocked Request From Origin: ${origin}`);
      callback(null, true); // Temporarily allow or pass through to inspect
    }
  },
  credentials: true
}));

// Parse JSON and serve static files
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const PORT = process.env.PORT || 3000;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const RESEND_API_KEY = process.env.RESEND_API_KEY;

const resend = new Resend(RESEND_API_KEY);

if (!GEMINI_API_KEY) console.warn('⚠️ WARNING: GEMINI_API_KEY is not set');
if (!RESEND_API_KEY) console.warn('⚠️ WARNING: RESEND_API_KEY is not set');

// Rate Limiter (IPv6 compliant)
const generateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    const forwarded = req.headers['x-forwarded-for'];
    const rawIp = forwarded ? forwarded.split(',')[0].trim() : (req.ip || req.socket.remoteAddress);
    return ipKeyGenerator(rawIp);
  },
  handler: (req, res) => {
    return res.status(429).json({
      error: 'Limit reached: You can only generate 3 times every 15 minutes.'
    });
  }
});

// Primary and fallback models
const GEMINI_MODELS = [
  'gemini-3.5-flash',
  'gemini-2.5-pro'
];

const geminiUrl = (model) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function callGeminiWithRetry(model, promptText, retries = 2) {
  for (let i = 0; i <= retries; i++) {
    try {
      const response = await fetch(geminiUrl(model), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: promptText }] }]
        })
      });

      if ((response.status === 429 || response.status === 503) && i < retries) {
        await sleep(2000 * (i + 1));
        continue;
      }

      return response;
    } catch (err) {
      if (i === retries) throw err;
      await sleep(1000);
    }
  }
}

// POST /api/generate Route
app.post('/api/generate', generateLimiter, async (req, res) => {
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
      const response = await callGeminiWithRetry(model, prompt);

      if (response.status === 503 || response.status === 429) {
        lastErrorStatus = response.status;
        lastErrorMessage = `Google API quota exceeded on ${model} (${response.status}). Please wait a minute and try again.`;
        continue;
      }

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        lastErrorStatus = response.status;
        lastErrorMessage = (errData.error && errData.error.message) || `Gemini API error: ${response.status}`;
        continue;
      }

      const data = await response.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!text) {
        lastErrorStatus = 502;
        lastErrorMessage = `Model ${model} returned no usable content.`;
        continue;
      }

      return res.json({ text });

    } catch (err) {
      lastErrorMessage = err.message;
    }
  }

  return res.status(lastErrorStatus).json({ error: lastErrorMessage });
});

// POST /api/send-email
app.post('/api/send-email', async (req, res) => {
  const body = req.body || {};
  
  const email = body.email || body.toEmail || body.recipient || body.to || body.userEmail;
  const name = body.name || body.userName || body.fullName;
  const content = body.content || body.text || body.matrix;

  if (!RESEND_API_KEY) {
    return res.status(500).json({ error: 'Server missing RESEND_API_KEY.' });
  }

  if (!email) {
    return res.status(400).json({ error: 'Recipient email address is required.' });
  }

  try {
    const { data, error } = await resend.emails.send({
      from: 'JM Real Estate Photos <info@jmrealestatephotos.com>',
      to: [email],
      subject: 'Your Generated Content Matrix',

      html: `
        <h2>Hello ${name || 'Valued User'},</h2>
        <p>Here is your generated content matrix:</p>
        <div style="background: #111; color: #fff; padding: 20px; border-radius: 8px;">
          ${content || '<p>No content generated.</p>'}
        </div>
      `
    });

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    return res.json({ success: true, data });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Internal server error.' });
  }
});

// GET /api/health
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running!' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});