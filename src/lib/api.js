const dataSources = {};
export function getDataSources() { return { ...dataSources }; }

function getToken() {
  const hash = window.location.hash;
  const match = hash.match(/token=([^&]+)/);
  if (match) return match[1];
  return localStorage.getItem('oc_token') || '';
}

export function setToken(token) {
  localStorage.setItem('oc_token', token);
}

// --- RPC (for health/status/presence) ---
async function gwCall(method, params = {}) {
  const token = getToken();
  const res = await fetch('/gw-rpc', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ method, params, token }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || `${res.status}`);
  }
  return res.json();
}

// --- CLI proxy ---
async function cliCall(command) {
  const res = await fetch('/gw-cli', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ command }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || `${res.status}`);
  }
  return res.json();
}

// --- Data reader (file by default, ?mode=cli for CLI) ---
async function gwData(type, mode = 'file') {
  const res = await fetch(`/gw-data?type=${type}${mode === 'cli' ? '&mode=cli' : ''}`);
  if (!res.ok) throw new Error(`${res.status}`);
  return res.json();
}

// --- Core (RPC) ---
export async function fetchHealth() {
  try { return await gwCall('health'); } catch { return null; }
}
export async function fetchStatus() {
  try { return await gwCall('status'); } catch { return null; }
}
export async function fetchPresence() {
  try { return await gwCall('system-presence'); } catch { return []; }
}

// --- Logs (file reader) ---
export async function fetchLogs() {
  try {
    const res = await fetch('/gw-logs');
    if (!res.ok) throw new Error(res.statusText);
    return res.json();
  } catch { return []; }
}

// --- Devices ---
export async function fetchDevices(mode) {
  try {
    const data = await gwData('devices', mode);
    dataSources.devices = data._source || 'file';
    return data;
  } catch { return null; }
}
export async function approveDevice(requestId) {
  return cliCall(`devices approve ${requestId}`);
}
export async function rejectDevice(requestId) {
  return cliCall(`devices reject ${requestId}`);
}

// --- Pairing ---
export async function fetchPairingRequests() {
  try {
    const data = await gwData('pairing');
    dataSources.pairing = data._source || 'file';
    return data;
  } catch { return null; }
}
export async function approvePairing(channel, code) {
  return cliCall(`pairing approve ${channel} ${code}`);
}

// --- Agents ---
export async function fetchAgents(mode) {
  try {
    const data = await gwData('agents', mode);
    dataSources.agents = data._source || 'file';
    return Array.isArray(data.agents) ? data.agents : [];
  } catch { return []; }
}

// --- Channels ---
export async function fetchChannelUsage(mode) {
  try {
    const data = await gwData('channels', mode);
    dataSources.channels = data._source || 'file';
    return data;
  } catch { return null; }
}

// --- Models ---
export async function fetchModels(mode) {
  try {
    const data = await gwData('models', mode);
    dataSources.models = data._source || 'file';
    return data;
  } catch { return null; }
}

// --- Sessions ---
export async function fetchSessionPreview(key, limit = 20) {
  try { return await gwCall('sessions.preview', { key, limit }); } catch { return null; }
}

// --- Agent Detail ---
export async function fetchAgentDetail(agentId) {
  try {
    const res = await fetch(`/gw-data?type=agent-detail&id=${encodeURIComponent(agentId)}`);
    if (!res.ok) throw new Error(`${res.status}`);
    return res.json();
  } catch { return null; }
}

// --- Cron ---
export async function fetchCronJobs(mode) {
  try {
    const data = await gwData('cron', mode);
    dataSources.cron = data._source || 'file';
    return data;
  } catch { return null; }
}
export async function runCronJob(jobId) {
  return cliCall(`cron run ${jobId}`);
}
export async function removeCronJob(jobId) {
  return cliCall(`cron remove ${jobId}`);
}
