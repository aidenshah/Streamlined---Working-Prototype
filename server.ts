import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

type AuthRole = 'coordinator' | 'developer';

interface StoredPasswordHash {
  salt: string;
  hash: string;
}

const SESSION_SIGNING_KEY = process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const claimedRoleHashes: Partial<Record<AuthRole, StoredPasswordHash>> = {};

function getConfiguredEnvPassword(role: AuthRole): string {
  const raw = role === 'coordinator' ? process.env.COORDINATOR_PASSWORD : process.env.DEVELOPER_PASSWORD;
  return typeof raw === 'string' ? raw.trim() : '';
}

function isRoleConfigured(role: AuthRole): boolean {
  return Boolean(getConfiguredEnvPassword(role) || claimedRoleHashes[role]);
}

function timingSafeCompareStrings(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function verifyPasswordForRole(role: AuthRole, candidate: string): boolean {
  const envPass = getConfiguredEnvPassword(role);
  if (envPass) {
    return timingSafeCompareStrings(candidate, envPass);
  }
  const stored = claimedRoleHashes[role];
  if (!stored) return false;
  const derived = crypto.scryptSync(candidate, stored.salt, 64);
  const expected = Buffer.from(stored.hash, 'hex');
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
}

function signSessionToken(role: AuthRole): string {
  const now = Date.now();
  const payload = {
    role,
    iat: now,
    exp: now + 12 * 60 * 60 * 1000,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

function verifySessionToken(token: string): { valid: boolean; role?: AuthRole } {
  const parts = token.split('.');
  if (parts.length !== 2) return { valid: false };
  const [encodedPayload, providedSig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(encodedPayload)
    .digest('base64url');
  const bufProvided = Buffer.from(providedSig);
  const bufExpected = Buffer.from(expectedSig);
  if (bufProvided.length !== bufExpected.length || !crypto.timingSafeEqual(bufProvided, bufExpected)) {
    return { valid: false };
  }
  try {
    const parsed = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as {
      role?: AuthRole;
      exp?: number;
    };
    if (
      (parsed.role === 'coordinator' || parsed.role === 'developer') &&
      typeof parsed.exp === 'number' &&
      parsed.exp > Date.now()
    ) {
      return { valid: true, role: parsed.role };
    }
  } catch {
    return { valid: false };
  }
  return { valid: false };
}

function loadStreamWatchSkill(): string {
  const skillPath = path.join(__dirname, 'public', 'assets', 'aistudio', 'SKILL_ee6a6dd6.md');
  try {
    return fs.readFileSync(skillPath, 'utf-8');
  } catch (err) {
    console.warn('Could not read SKILL_ee6a6dd6.md, using fallback persona:', err);
    return 'You are StreamWatch Assistant for The Watershed Institute. Help volunteers safely follow CAT, BAT, and BACT sampling protocols.';
  }
}

const STREAMWATCH_REFERENCE_KNOWLEDGE = `
=== OFFICIAL STREAMWATCH REFERENCE SUMMARY (2026 SEASON) ===
Organization: The Watershed Institute · StreamWatch Volunteer Water Quality Monitoring Program
Watershed Center Address: 31 Titus Mill Road, Pennington, NJ 08534 (Side research lab entrance next to the pond overlook)
Lab Operating Hours: Monday – Friday, 9:00 AM – 5:00 PM (BACT Sunday coolers open 8:00 AM – 1:00 PM)
Staff Coordinator: Jian Smith · Email: jsmith@thewatershed.org · Program Email: streamwatch@thewatershed.org · Phone: (609) 737-3735

1. CHEMICAL ACTION TEAM (CAT)
- Schedule: Monthly, 3rd Saturday or Sunday between 10:00 AM – 12:00 PM (year-round).
- Sample Delivery: Deliver water samples to TWI within 24 hours of collection.
- Annual QA/QC Sessions: All volunteers must attend ONE QA/QC session per year (LaMotte: Feb 5 & Oct 15 @ 5–7 pm, Feb 7 & Oct 17 @ 10 am–12 pm; Hanna Meters: Tue & Thu prior to sampling in Jan, Jul & Oct).
- Two Subteams:
  a) Hanna Multi-Parameter Meter Team: Measures temperature, pH, dissolved oxygen (DO), and conductivity at 2–3 sites. Submits hard copy data sheets in person with sample bottles. Quarterly meter kit return deadlines for lab maintenance: March 16, June 22, September 21, and December 21, 2026.
     - Hanna DO Calibration: Inspect membrane cap for bubbles/tears; power meter on for 15 minutes to stabilize; moisten sponge in protective collar with clean water (damp, not dripping); insert probe without submerging tip; press CAL, select DO, wait for steady reading (2–3 min), confirm 100.0%.
  b) LaMotte Wet Chemistry Team: Colorimetric & Winkler DO titration testing. Downloads digital PDF field sheet and emails completed PDF to Jian Smith (jsmith@thewatershed.org) within 24 hours. Wear safety goggles and nitrile gloves with Sulfuric Acid 1:1 and fixing reagents.

2. BIOLOGICAL ACTION TEAM (BAT)
- Schedule: Spring 6-week window, April 12 – May 23, 2026.
- Key 2026 Dates: Field Day Training Sat Apr 11 (10 am–1 pm, rain date Apr 18); Team Kickoff Day Sat Apr 11 (1:30–4 pm at Watershed Center); Field Accreditation Sat Apr 18 (10 am–1 pm, rain date Apr 25).
- Accreditation: New volunteers sample with an accredited partner their first season. Accreditation renews every 3 years. Teams of 2–4 volunteers (1–3 sites). Never sample BAT alone.
- Protocol: Kick-sample rocky riffle with 500-micron D-frame net (3 minutes upstream). Sort random 100-organism subsample in pan and preserve in 95% ethanol with pencil-written paper label inside jar.
- Forms & Submission: Print Habitat & Macroinvertebrate Data Sheet and EPA Rapid Bioassessment Protocol (High Gradient for rocky cobble streams; Low Gradient for slow/sandy/muddy streams). Complete in pencil and drop off paper sheets + preserved jar to Jian at the Watershed Center.

3. BACTERIAL ACTION TEAM (BACT)
- Schedule: Summer Sundays, May 17 – August 23, 2026 across three 5-week sessions:
  - Session A: May 17 – June 14 (Online training by May 16)
  - Session B: June 21 – July 19 (Online training by June 20)
  - Session C: July 26 – August 23 (Online training by July 25)
- Collection & Drop-Off: Sample Sundays 8:00 AM – 12:00 PM. Deliver chilled sample on ice (<10°C) to Watershed Center side lab by 1:00 PM (strictly within 5 hours of collection).
- Bottle Rule: Use sterile 120 mL Idexx bottle. Do NOT rinse the bottle. Do NOT discard the sodium thiosulfate tablet inside. Plunge mouth-down 6–12 inches underwater facing upstream, fill to 100 mL line, cap tightly, chill on ice.
- Data Submission: Online ArcGIS Survey123 form (https://arcg.is/0nvaja) submitted same Sunday.

4. FIELD SAFETY PRIORITY #1
- Safety ALWAYS overrides sampling. Never break through ice, walk on frozen/steep banks, or enter water above knee depth or with fast/flooded currents. Sample in pairs whenever possible. If conditions are unsafe, cancel/postpone and notify Jian Smith.

5. FORMATTING FOR DASHBOARD USERS
- Many volunteers are older adults using phones or laptops. Keep responses clear, warm, easy to scan, and avoid unnecessary jargon or raw markdown clutter.
`;

const BASE_SKILL = loadStreamWatchSkill();
const SYSTEM_INSTRUCTION = `${BASE_SKILL}\n\n${STREAMWATCH_REFERENCE_KNOWLEDGE}`;

interface ChatTurn {
  role: 'user' | 'model';
  text: string;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/auth/status', (_req, res) => {
    res.json({
      coordinatorConfigured: isRoleConfigured('coordinator'),
      developerConfigured: isRoleConfigured('developer'),
    });
  });

  app.post('/api/auth/setup', (req, res) => {
    const body = req.body as { role?: unknown; password?: unknown };
    const role = body?.role;
    const password = typeof body?.password === 'string' ? body.password : '';

    if (role !== 'coordinator' && role !== 'developer') {
      res.status(400).json({ error: 'Invalid staff role specified.' });
      return;
    }

    if (isRoleConfigured(role)) {
      res.status(409).json({
        error: 'A password is already configured for this role. Please sign in with your password.',
      });
      return;
    }

    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    claimedRoleHashes[role] = { salt, hash };

    const token = signSessionToken(role);
    res.status(201).json({ token, role });
  });

  app.post('/api/auth/login', (req, res) => {
    const body = req.body as { role?: unknown; password?: unknown };
    const role = body?.role;
    const password = typeof body?.password === 'string' ? body.password : '';

    if (role !== 'coordinator' && role !== 'developer') {
      res.status(400).json({ error: 'Invalid staff role specified.' });
      return;
    }

    if (!isRoleConfigured(role)) {
      res.status(409).json({
        needsSetup: true,
        error: 'No password has been set yet for this role. Please create one first.',
      });
      return;
    }

    if (!password || !verifyPasswordForRole(role, password)) {
      res.status(401).json({ error: 'Incorrect password. Access denied.' });
      return;
    }

    const token = signSessionToken(role);
    res.json({ token, role });
  });

  app.get('/api/auth/session', (req, res) => {
    const authHeader = req.headers.authorization;
    const token =
      typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : '';
    if (!token) {
      res.status(401).json({ valid: false });
      return;
    }
    const result = verifySessionToken(token);
    if (!result.valid) {
      res.status(401).json({ valid: false });
      return;
    }
    res.json({ valid: true, role: result.role });
  });

  app.post('/api/chat', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Please set GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const body = req.body as { message?: unknown; history?: unknown };
    const message = typeof body?.message === 'string' ? body.message.trim() : '';
    if (!message) {
      res.status(400).json({ error: 'Please enter a question before sending.' });
      return;
    }

    const rawHistory = Array.isArray(body?.history) ? body.history : [];
    const cleanedTurns = rawHistory
      .filter(
        (item): item is ChatTurn =>
          Boolean(item) &&
          typeof item === 'object' &&
          ((item as ChatTurn).role === 'user' || (item as ChatTurn).role === 'model') &&
          typeof (item as ChatTurn).text === 'string' &&
          (item as ChatTurn).text.trim().length > 0
      )
      .slice(-16);

    // Ensure history alternates user -> model and ends with model so Gemini chats API accepts it cleanly
    const normalizedTurns: ChatTurn[] = [];
    for (const turn of cleanedTurns) {
      const last = normalizedTurns[normalizedTurns.length - 1];
      if (!last) {
        if (turn.role === 'user') {
          normalizedTurns.push({ role: 'user', text: turn.text.trim() });
        }
      } else if (last.role !== turn.role) {
        normalizedTurns.push({ role: turn.role, text: turn.text.trim() });
      }
    }
    if (normalizedTurns.length > 0 && normalizedTurns[normalizedTurns.length - 1].role === 'user') {
      normalizedTurns.pop();
    }

    const formattedHistory = normalizedTurns.map((item) => ({
      role: item.role,
      parts: [{ text: item.text }],
    }));

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const withTimeout = <T>(promise: Promise<T>, ms: number, label: string): Promise<T> => {
        let timer: ReturnType<typeof setTimeout>;
        return Promise.race([
          promise.finally(() => clearTimeout(timer)),
          new Promise<never>((_, reject) => {
            timer = setTimeout(() => {
              const timeoutErr = new Error(`${label} timed out after ${ms}ms`) as Error & {
                status?: number;
              };
              timeoutErr.status = 504;
              reject(timeoutErr);
            }, ms);
          }),
        ]);
      };

      const sendWithFallback = async () => {
        const attempts: Array<{
          model: string;
          thinkingLevel: ThinkingLevel;
          timeoutMs: number;
          delayBeforeMs: number;
        }> = [
          {
            model: 'gemini-4-hydrogen',
            thinkingLevel: ThinkingLevel.LOW,
            timeoutMs: 14000,
            delayBeforeMs: 0,
          },
          {
            model: 'gemini-3.5-flash-lite',
            thinkingLevel: ThinkingLevel.MINIMAL,
            timeoutMs: 12000,
            delayBeforeMs: 0,
          },
          {
            model: 'gemini-3.5-flash-lite',
            thinkingLevel: ThinkingLevel.MINIMAL,
            timeoutMs: 12000,
            delayBeforeMs: 400,
          },
        ];

        let lastErr: unknown;
        for (const step of attempts) {
          if (step.delayBeforeMs > 0) {
            await new Promise((resolve) => setTimeout(resolve, step.delayBeforeMs));
          }
          try {
            const chat = ai.chats.create({
              model: step.model,
              history: formattedHistory,
              config: {
                systemInstruction: SYSTEM_INSTRUCTION,
                thinkingConfig: { thinkingLevel: step.thinkingLevel },
              },
            });
            return await withTimeout(
              chat.sendMessage({ message }),
              step.timeoutMs,
              step.model
            );
          } catch (err: unknown) {
            lastErr = err;
            const errObj = err as { status?: number; message?: string };
            const msg = typeof errObj?.message === 'string' ? errObj.message : '';
            const isRetryable =
              errObj?.status === 504 ||
              errObj?.status === 503 ||
              errObj?.status === 502 ||
              errObj?.status === 429 ||
              errObj?.status === 404 ||
              msg.includes('503') ||
              msg.includes('429') ||
              msg.includes('404') ||
              msg.includes('NOT_FOUND') ||
              msg.includes('UNAVAILABLE') ||
              msg.includes('timed out');
            console.warn(
              `Gemini attempt failed (${step.model}):`,
              errObj?.status || '',
              msg.slice(0, 180)
            );
            if (!isRetryable) {
              throw err;
            }
          }
        }
        throw lastErr;
      };

      const response = await sendWithFallback();
      const replyText = (response?.text ?? '').trim();

      if (!replyText) {
        res.status(502).json({
          error: 'The assistant returned an empty response. Please try asking again or email Jian Smith.',
        });
        return;
      }

      res.json({
        reply: replyText,
        sourceDoc: 'StreamWatch Assistant Skill & 2026 Handbooks',
      });
    } catch (err: unknown) {
      const errObj = err as { status?: number; message?: string };
      let status =
        typeof errObj?.status === 'number' && Number.isInteger(errObj.status) && errObj.status >= 400 && errObj.status <= 599
          ? errObj.status
          : 500;
      let rawMsg = errObj?.message || 'Unable to reach Gemini right now.';

      const jsonStart = rawMsg.indexOf('{');
      if (jsonStart !== -1) {
        try {
          const parsed = JSON.parse(rawMsg.slice(jsonStart)) as {
            error?: { code?: number; message?: string };
          };
          if (
            typeof parsed?.error?.code === 'number' &&
            Number.isInteger(parsed.error.code) &&
            parsed.error.code >= 400 &&
            parsed.error.code <= 599
          ) {
            status = parsed.error.code;
          }
          if (parsed?.error?.message) rawMsg = parsed.error.message;
        } catch {
          // keep rawMsg
        }
      }

      console.error('Gemini /api/chat error:', status, rawMsg);
      res.status(status).json({
        code: status,
        error:
          status === 400 || status === 401 || status === 403
            ? 'Gemini API key error. Please check your GEMINI_API_KEY in Settings > Secrets.'
            : status === 429
            ? 'Gemini rate or quota limit reached (429). Please check your API key tier in Settings > Secrets or try again shortly.'
            : status === 503 || status === 504
            ? 'Gemini servers are experiencing high demand right now. Please try again in a moment, or email Jian Smith.'
            : `The assistant could not answer right now (${rawMsg}).`,
      });
    }
  });

  app.use('/api', (err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    const errObj = err as { status?: number; message?: string };
    const status =
      typeof errObj?.status === 'number' && Number.isInteger(errObj.status) && errObj.status >= 400 && errObj.status <= 599
        ? errObj.status
        : 500;
    console.error('API middleware error:', status, errObj?.message || err);
    res.status(status).json({
      error: errObj?.message || 'Unexpected server error while handling request.',
    });
  });

  if (isProduction) {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`StreamWatch server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
