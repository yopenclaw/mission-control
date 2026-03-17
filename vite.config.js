import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { WebSocket } from 'ws'
import * as fs from 'fs'
import { execSync } from 'child_process'

const GW_URL = 'ws://127.0.0.1:18789';

// Persistent WebSocket connection to gateway
let gwConn = null; // { ws, ready, pending: Map<id, {resolve,reject,timer}> }

function getGwConnection(token) {
  if (gwConn && gwConn.ws.readyState === WebSocket.OPEN && gwConn.ready) {
    return Promise.resolve(gwConn);
  }
  // Close stale connection
  if (gwConn) {
    try { gwConn.ws.close(); } catch {}
    gwConn = null;
  }

  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`${GW_URL}?auth.token=${token}`, {
      headers: { Origin: 'http://127.0.0.1:18789' },
    });
    const connId = 'c-' + Math.random().toString(36).slice(2);
    const pending = new Map();
    const conn = { ws, ready: false, pending, token };

    const connectTimeout = setTimeout(() => {
      ws.close();
      reject(new Error('Gateway connect timeout'));
    }, 10000);

    ws.on('message', (data) => {
      try {
        const msg = JSON.parse(data.toString());

        // Handshake: wait for challenge, then connect
        if (msg.type === 'event' && msg.event === 'connect.challenge' && !conn.ready) {
          ws.send(JSON.stringify({
            type: 'req', id: connId, method: 'connect',
            params: {
              minProtocol: 3, maxProtocol: 3,
              auth: { token },
              role: 'operator',
              scopes: ['operator.read', 'operator.write', 'operator.admin', 'operator.approvals', 'operator.pairing'],
              client: {
                id: 'cli', displayName: 'Mission Control', version: '2026.3.13',
                mode: 'cli', platform: 'linux', instanceId: 'mc-' + connId,
              },
            },
          }));
          return;
        }

        // Connect response
        if (msg.type === 'res' && msg.id === connId && !conn.ready) {
          clearTimeout(connectTimeout);
          if (!msg.ok) {
            ws.close();
            reject(new Error(msg.error?.message || 'Connect failed'));
            return;
          }
          conn.ready = true;
          gwConn = conn;
          resolve(conn);
          return;
        }

        // RPC responses
        if (msg.type === 'res' && pending.has(msg.id)) {
          const p = pending.get(msg.id);
          pending.delete(msg.id);
          clearTimeout(p.timer);
          if (!msg.ok) p.reject(new Error(msg.error?.message || 'RPC error'));
          else p.resolve(msg.payload);
        }
      } catch {}
    });

    ws.on('close', () => {
      // Reject all pending calls
      for (const [, p] of pending) {
        clearTimeout(p.timer);
        p.reject(new Error('Connection closed'));
      }
      pending.clear();
      if (gwConn === conn) gwConn = null;
    });

    ws.on('error', () => {
      clearTimeout(connectTimeout);
      if (gwConn === conn) gwConn = null;
      reject(new Error('Gateway connection failed'));
    });
  });
}

async function rpcCall(method, params, token) {
  const conn = await getGwConnection(token);
  return new Promise((resolve, reject) => {
    const id = 'r-' + Math.random().toString(36).slice(2);
    const timer = setTimeout(() => {
      conn.pending.delete(id);
      reject(new Error('RPC timeout'));
    }, 8000);
    conn.pending.set(id, { resolve, reject, timer });
    conn.ws.send(JSON.stringify({ type: 'req', id, method, params }));
  });
}

// Run openclaw CLI command and return JSON
function cliCall(args) {
  try {
    const out = execSync(`openclaw ${args} --json 2>/dev/null || openclaw ${args} 2>/dev/null`, {
      timeout: 20000,
      encoding: 'utf-8',
      env: {
        ...process.env,
        LINE_CHANNEL_ACCESS_TOKEN: process.env.LINE_CHANNEL_ACCESS_TOKEN || '',
        LINE_CHANNEL_SECRET: process.env.LINE_CHANNEL_SECRET || '',
      },
    });
    try { return JSON.parse(out); } catch { return { raw: out.trim() }; }
  } catch (err) {
    return { error: err.message };
  }
}

function getLogFilePath() {
  const today = new Date().toISOString().slice(0, 10);
  return `/tmp/openclaw/openclaw-${today}.log`;
}

function gatewayMiddleware() {
  return {
    name: 'gateway-rpc',
    configureServer(server) {
      // RPC proxy (for health/status/presence that work without scopes)
      server.middlewares.use('/gw-rpc', async (req, res) => {
        if (req.method !== 'POST') { res.writeHead(405); res.end('Method not allowed'); return; }
        let body = '';
        for await (const chunk of req) body += chunk;
        let parsed;
        try { parsed = JSON.parse(body); } catch { res.writeHead(400); res.end('Invalid JSON'); return; }
        const { method, params, token } = parsed;
        try {
          const result = await rpcCall(method, params || {}, token || '');
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(result));
        } catch (err) {
          // Fallback to CLI for health/status
          if (method === 'health' || method === 'status') {
            const cli = cliCall(`gateway call ${method}`);
            if (cli && !cli.error) {
              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify(cli));
              return;
            }
          }
          res.writeHead(502, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: err.message }));
        }
      });

      // CLI proxy (for commands that need device scopes)
      server.middlewares.use('/gw-cli', async (req, res) => {
        if (req.method !== 'POST') { res.writeHead(405); res.end('Method not allowed'); return; }
        let body = '';
        for await (const chunk of req) body += chunk;
        let parsed;
        try { parsed = JSON.parse(body); } catch { res.writeHead(400); res.end('Invalid JSON'); return; }
        const { command } = parsed;
        const allowed = [
          'devices list', 'devices approve', 'devices reject',
          'pairing list', 'pairing approve',
          'cron list', 'cron run', 'cron remove',
          'channels list', 'channels status',
          'agents list',
          'models list',
          'gateway call health',
          'gateway call status',
          'gateway call system-presence',
        ];
        if (!allowed.some(a => command.startsWith(a))) {
          res.writeHead(403, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Command not allowed' }));
          return;
        }
        const result = cliCall(command);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(result));
      });

      // Data endpoint: try CLI first, fallback to local files
      server.middlewares.use('/gw-data', (req, res) => {
        if (req.method !== 'GET') { res.writeHead(405); res.end('Method not allowed'); return; }
        const url = new URL(req.url, 'http://localhost');
        const type = url.searchParams.get('type');
        const HOME = process.env.HOME || '/home/yopenclaw';
        const OC = `${HOME}/.openclaw`;
        const respond = (data) => {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(data));
        };
        const readJson = (p) => {
          try { return JSON.parse(fs.readFileSync(p, 'utf-8')); } catch { return null; }
        };
        const forceCli = url.searchParams.get('mode') === 'cli';

        // CLI call with array handling
        const callCli = (cmd) => {
          const cli = cliCall(cmd);
          if (cli && !cli.error) {
            if (Array.isArray(cli)) return { _data: cli, _source: 'cli' };
            return { ...cli, _source: 'cli' };
          }
          return null;
        };

        // Read agent config from workspace files
        const readAgentsFromFiles = () => {
          const agentsDir = `${OC}/agents`;
          const agents = [];
          try {
            const entries = fs.readdirSync(agentsDir, { withFileTypes: true });
            for (const entry of entries) {
              if (!entry.isDirectory()) continue;
              const agentId = entry.name;
              const wsDir = `${agentsDir}/${agentId}/workspace`;
              const identityRaw = (() => { try { return fs.readFileSync(`${wsDir}/IDENTITY.md`, 'utf-8'); } catch { return ''; } })();
              const nameMatch = identityRaw.match(/\*\*Name:\*\*\s*(.+)/);
              const vibeMatch = identityRaw.match(/\*\*Vibe:\*\*\s*(.+)/);
              const emojiMatch = identityRaw.match(/\*\*Emoji:\*\*\s*(.+)/);
              // Also read agent config for model info
              const agentConf = readJson(`${OC}/agents/${agentId}/agent/agent.json`);
              agents.push({
                id: agentId, agentId,
                identityName: nameMatch?.[1]?.trim() || null,
                identityEmoji: emojiMatch?.[1]?.trim() || null,
                vibe: vibeMatch?.[1]?.trim() || null,
                model: agentConf?.model || null,
                workspace: fs.existsSync(wsDir) ? wsDir : null,
                isDefault: agentId === 'main',
              });
            }
          } catch {}
          return agents;
        };

        try {
          if (type === 'devices') {
            if (forceCli) {
              const cli = callCli('devices list --json');
              if (cli) { respond(cli); return; }
            }
            const paired = readJson(`${OC}/devices/paired.json`) || {};
            respond({ paired: Object.values(paired), pending: [], _source: 'file' });
          } else if (type === 'pairing') {
            const data = readJson(`${OC}/credentials/line-pairing.json`) || { requests: [] };
            respond({ channel: 'line', requests: data.requests || [], _source: 'file' });
          } else if (type === 'cron') {
            if (forceCli) {
              const cli = callCli('cron list --json');
              if (cli) { respond(cli); return; }
            }
            const data = readJson(`${OC}/cron/jobs.json`) || { jobs: [] };
            respond({ ...data, _source: 'file' });
          } else if (type === 'agents') {
            if (forceCli) {
              const cli = callCli('agents list --json');
              if (cli) {
                const agents = cli._data || [];
                respond({ agents, _source: 'cli' }); return;
              }
            }
            respond({ agents: readAgentsFromFiles(), _source: 'file' });
          } else if (type === 'channels') {
            if (forceCli) {
              const cli = callCli('channels list --json');
              if (cli) { respond(cli); return; }
            }
            respond({ chat: {}, auth: [], usage: {}, _source: 'file' });
          } else if (type === 'models') {
            if (forceCli) {
              const cli = callCli('models list --json');
              if (cli) { respond(cli); return; }
            }
            respond({ models: [], _source: 'file' });
          } else if (type === 'agent-detail') {
            const agentId = url.searchParams.get('id') || 'main';
            const agentDir = `${OC}/agents/${agentId}`;
            const agentWsDir = `${agentDir}/workspace`;
            // For "main" agent also check the top-level workspace dir
            const mainWsDir = `${OC}/workspace`;

            const readFile = (paths) => {
              for (const p of paths) {
                try { return fs.readFileSync(p, 'utf-8'); } catch {}
              }
              return null;
            };

            const wsPaths = (filename) => {
              const candidates = [`${agentWsDir}/${filename}`];
              if (agentId === 'main') candidates.push(`${mainWsDir}/${filename}`);
              return candidates;
            };

            const soul = readFile(wsPaths('SOUL.md'));
            const identity = readFile(wsPaths('IDENTITY.md'));
            const heartbeat = readFile(wsPaths('HEARTBEAT.md'));
            const user = readFile(wsPaths('USER.md'));
            const agentConf = readJson(`${agentDir}/agent/agent.json`);

            // Cron jobs filtered by agentId
            const cronData = readJson(`${OC}/cron/jobs.json`) || { jobs: [] };
            const cronJobs = (cronData.jobs || []).filter((j) => j.agentId === agentId);

            respond({
              agentId,
              soul,
              identity,
              heartbeat,
              user,
              agentConf,
              cronJobs,
              workspace: fs.existsSync(agentWsDir) ? agentWsDir : (agentId === 'main' && fs.existsSync(mainWsDir) ? mainWsDir : null),
              _source: 'file',
            });
          } else {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Unknown type' }));
          }
        } catch (err) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: err.message }));
        }
      });

      // Log file reader
      server.middlewares.use('/gw-logs', (req, res) => {
        if (req.method !== 'GET') { res.writeHead(405); res.end('Method not allowed'); return; }
        const logFile = getLogFilePath();
        try {
          if (!fs.existsSync(logFile)) {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify([]));
            return;
          }
          const content = fs.readFileSync(logFile, 'utf-8');
          const lines = content.split('\n').filter(Boolean);
          const entries = lines.slice(-100).map((line) => {
            try { return JSON.parse(line); } catch { return { raw: line, ts: new Date().toISOString() }; }
          });
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(entries));
        } catch (err) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: err.message }));
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), gatewayMiddleware()],
  server: {
    allowedHosts: true,
  },
})
