// ✅ Correct Akool Avatar Integration

export interface AkoolConfig {
  clientId: string;
  secret: string;
  baseUrl: string; // API base URL
}

export interface AkoolSessionResponse {
  _id: string; // session ID
  status: number;
  stream_urls: {
    client_pull_stream_url: string;
    client_chat_room_url: string;
    server_chat_room_url: string;
  };
}

export const AKOOL_CONFIG: AkoolConfig = {
  // Use raw values exactly as provided (API accepts them as-is). Remove forced base64 decoding which broke auth.
  clientId: process.env.AKOOL_CLIENT_ID || "",
  secret: process.env.AKOOL_SECRET || "",
  baseUrl: process.env.AKOOL_BASE_URL || "https://openapi.akool.com/api/open/v4",
};

// Debug flag & helper
const AKOOL_DEBUG_ENABLED = process.env.AKOOL_DEBUG === 'true';
const dbg = (...args: any[]) => { if (AKOOL_DEBUG_ENABLED) console.log('[AKOOL_DEBUG]', ...args); };
const mask = (t?: string) => (t ? t.slice(0, 12) + '...' : '');

// Optional helper if later you truly receive a base64-wrapped credential
export const decodeIfBase64 = (val: string) => {
  if (!val) return val;
  // Heuristic: only decode if it is valid base64 and decoding yields printable ascii without nulls
  const b64Regex = /^[A-Za-z0-9+/]+={0,2}$/;
  if (!b64Regex.test(val)) return val;
  try {
    const buf = Buffer.from(val, 'base64');
    const text = buf.toString('utf-8');
    if (/^[\x20-\x7E]+$/.test(text)) return text; // printable
    return val;
  } catch { return val; }
};

// Accept either AKOOL_TOKEN or AKOOL_STATIC_TOKEN
export const AKOOL_STATIC_TOKEN = (
  process.env.AKOOL_TOKEN || process.env.AKOOL_STATIC_TOKEN || ""
).trim();

dbg('Module init; token length', AKOOL_STATIC_TOKEN.length, 'baseUrl', AKOOL_CONFIG.baseUrl);

// Define endpoints
export const AKOOL_ENDPOINTS = {
  CREATE_SESSION: "/liveAvatar/session/create",
  START_STREAM: "/liveAvatar/session/openStream",
  SEND_MESSAGE: "/liveAvatar/message/send",
  GET_STATUS: "/liveAvatar/session/detail",
  END_SESSION: "/liveAvatar/session/close",
};

// Response type for AkoolService
export interface AkoolStreamResponse {
  sessionId: string;
  streamUrl: string;
  status: string;
}

// Speech request payload type
export interface AkoolSpeechRequest {
  sessionId: string;
  text: string;
  voice?: string;
  emotion?: string;
}

// --------------------
// 🔑 Token provider (treat token as static API key)
// --------------------
export const fetchAkoolToken = async (): Promise<string> => {
  if (!AKOOL_STATIC_TOKEN) {
    throw new Error("AKOOL_TOKEN / AKOOL_STATIC_TOKEN not set in environment.");
  }
  dbg('Using static token', mask(AKOOL_STATIC_TOKEN));
  return AKOOL_STATIC_TOKEN;
};

// Use token directly as API key; include both patterns for safety
export const getAkoolHeaders = (token: string): Record<string, string> => {
  const headers = {
    'X-API-Key': token,
    Authorization: token,
    'Content-Type': 'application/json',
  } as Record<string, string>;
  dbg('Prepared headers (masked)', { 'X-API-Key': mask(token), Authorization: mask(token) });
  return headers;
};

// --------------------
// 🎭 Create Session
// --------------------
export const createAkoolSession = async (
  token: string,
  avatarId: string = "Kai_1080P_back"
): Promise<AkoolSessionResponse> => {
  const controller = new AbortController();
  const timeoutMs = Number(process.env.AKOOL_FETCH_TIMEOUT_MS || 15000);
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const url = `${AKOOL_CONFIG.baseUrl}${AKOOL_ENDPOINTS.CREATE_SESSION}`;
    const body = { avatar_id: avatarId };
    dbg('createSession ->', { url, body, timeoutMs });
    const res = await fetch(url, {
      method: "POST",
      headers: getAkoolHeaders(token),
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    dbg('createSession status', res.status, res.statusText);
    const raw = await res.text();
    dbg('createSession raw (first 600 chars):', raw.slice(0, 600));
    let parsed: any = {};
    try { parsed = JSON.parse(raw); } catch { dbg('createSession JSON parse failed'); }
    if (parsed && typeof parsed === 'object') {
      dbg('createSession level1 keys', Object.keys(parsed));
      if (parsed.data) dbg('createSession data keys', Object.keys(parsed.data));
    }
    // Return original parsed structure to caller
    return parsed;
  } finally {
    clearTimeout(timeout);
  }
};

// --------------------
// 📡 Get Session Status
// --------------------
export const getSessionStatus = async (
  token: string,
  sessionId: string
): Promise<any> => {
  const controller = new AbortController();
  const timeoutMs = Number(process.env.AKOOL_FETCH_TIMEOUT_MS || 10000);
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const url = `${AKOOL_CONFIG.baseUrl}${AKOOL_ENDPOINTS.GET_STATUS}?id=${sessionId}`;
    dbg('getStatus ->', { url, sessionId });
    const res = await fetch(url, { headers: getAkoolHeaders(token), signal: controller.signal });
    dbg('getStatus status', res.status, res.statusText);
    const raw = await res.text();
    dbg('getStatus raw (first 400 chars):', raw.slice(0, 400));
    let parsed: any = {}; try { parsed = JSON.parse(raw); } catch {}
    return parsed;
  } finally { clearTimeout(timeout); }
};

// --------------------
// 🛑 End Session
// --------------------
export const endAkoolSession = async (
  token: string,
  sessionId: string
): Promise<any> => {
  const controller = new AbortController();
  const timeoutMs = Number(process.env.AKOOL_FETCH_TIMEOUT_MS || 10000);
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const url = `${AKOOL_CONFIG.baseUrl}${AKOOL_ENDPOINTS.END_SESSION}`;
    const body = { id: sessionId };
    dbg('endSession ->', { url, body });
    const res = await fetch(url, {
      method: "POST",
      headers: getAkoolHeaders(token),
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    dbg('endSession status', res.status, res.statusText);
    const raw = await res.text();
    dbg('endSession raw (first 400 chars):', raw.slice(0, 400));
    let parsed: any = {}; try { parsed = JSON.parse(raw); } catch {}
    return parsed;
  } finally { clearTimeout(timeout); }
};
