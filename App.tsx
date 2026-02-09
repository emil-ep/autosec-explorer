import React, { useState, useEffect, useCallback } from 'react';
import { Terminal } from './components/Terminal';
import { NetworkGraph } from './components/NetworkGraph';
import { VulnerabilityReport } from './components/VulnerabilityReport';
import { mockFetch } from './services/mockTarget';
import { api } from './services/api';
import { AgentPhase, AgentState, Endpoint, LogEntry, Vulnerability } from './types';
import { MOCK_TARGET_URL, STEP_DELAY_MS } from './constants';

const initialState: AgentState = {
  phase: AgentPhase.IDLE,
  logs: [],
  endpoints: [],
  vulnerabilities: [],
  currentTask: null,
  targetUrl: MOCK_TARGET_URL,
  scanId: null,
};

export default function App() {
  const [state, setState] = useState<AgentState>(initialState);
  const [credentials, setCredentials] = useState({ username: 'testuser', password: 'password' });
  const [tick, setTick] = useState(0); // Counter to force re-renders

  // Helper to add logs
  const log = useCallback((message: string, type: LogEntry['type'] = 'info') => {
    setState(prev => ({
      ...prev,
      logs: [...prev.logs, {
        id: Math.random().toString(36).substr(2, 9),
        timestamp: Date.now(),
        message,
        type,
        phase: prev.phase
      }]
    }));
  }, []);

  // --- AGENT CORE LOOP ---
  // This effect drives the autonomous behavior based on the current Phase
  useEffect(() => {
    const runAgentLoop = async () => {
      if (state.phase === AgentPhase.IDLE || state.phase === AgentPhase.FINISHED) return;

      // 1. AUTHENTICATION PHASE
      if (state.phase === AgentPhase.AUTHENTICATING) {
        log(`Initiating secure handshake with ${state.targetUrl}...`, 'action');
        try {
          // Create Profile and Start Scan via Backend
          const profile = await api.createProfile({
            name: 'User Test',
            targetUrl: state.targetUrl,
            username: credentials.username,
            password: credentials.password
          });

          if (profile && profile.id) {
            log('Profile created. Initiating scan session...', 'success');
            const scan = await api.startScan(profile.id);

            if (scan && scan.id) {
              log('Authentication successful. Crawler started.', 'success');
              setState(prev => ({
                ...prev,
                phase: AgentPhase.EXPLORING,
                scanId: scan.id
              }));
            } else {
              throw new Error('Failed to start scan');
            }
          } else {
            throw new Error('Failed to create profile');
          }
        } catch (e) {
          console.error(e);
          log('Network error during auth/scan init.', 'error');
          setState(prev => ({ ...prev, phase: AgentPhase.IDLE }));
        }
        return;
      }

      // 2. EXPLORATION PHASE (Polling Backend)
      if (state.phase === AgentPhase.EXPLORING && state.scanId) {
        log('Polling crawler status...', 'info');
        try {
          const scanStatus = await api.getScanStatus(state.scanId);

          if (scanStatus.status === 'failed') {
            // Scan failed - show error and stop
            const errorMsg = scanStatus.logs || 'Scan failed. Please check credentials and target URL.';
            log(`Scan failed: ${errorMsg}`, 'error');
            setState(prev => ({ ...prev, phase: AgentPhase.IDLE }));
            return;
          }

          if (scanStatus.status === 'completed') {
            // Map backend endpoints to frontend Endpoints
            const newEndpoints: Endpoint[] = scanStatus.endpoints.map((e: any) => ({
              id: e.id,
              url: e.url,
              method: e.method,
              type: 'page', // Simplified for now
              discoveredAt: new Date(e.discoveredAt).getTime(),
              riskScore: 0, // Initial score
              status: 'discovered'
            }));

            setState(prev => ({
              ...prev,
              endpoints: newEndpoints,
              phase: AgentPhase.ANALYZING
            }));
            log(`Discovery complete. Found ${newEndpoints.length} nodes.`, 'success');
          } else {
            // Still running - keep polling
            await new Promise(r => setTimeout(r, 2000));
            // Force re-render to continue polling
            setTick(t => t + 1);
          }
        } catch (e) {
          log('Error polling scan status', 'error');
        }
        return;
      }

      // 3. ANALYSIS PHASE (Fetch Backend Vulnerabilities)
      if (state.phase === AgentPhase.ANALYZING && state.scanId) {
        log('Fetching vulnerability analysis from backend...', 'action');

        try {
          const response = await fetch(`http://localhost:3000/api/scan/${state.scanId}/vulnerabilities`);

          if (response.ok) {
            const backendVulns = await response.json();

            // Helper function to generate specific remediation advice
            const getRemediation = (type: string): string => {
              const remediations: Record<string, string> = {
                'Unauthenticated API Access': 'Implement authentication middleware for all API endpoints. Require valid session tokens or API keys. Use OAuth 2.0 or JWT for token-based authentication.',
                'Insecure Protocol': 'Enforce HTTPS for all production traffic. Redirect HTTP to HTTPS. Use HSTS (HTTP Strict Transport Security) headers to prevent protocol downgrade attacks.',
                'Sensitive Data Exposure': 'Implement proper access control checks. Validate user ownership before returning sensitive data. Use encryption for data at rest and in transit. Apply the principle of least privilege.'
              };
              return remediations[type] || 'Review the vulnerability details and apply appropriate security controls. Consult OWASP guidelines for best practices.';
            };

            // Map backend vulnerabilities to frontend format
            const newVulns = backendVulns.map((v: any) => ({
              id: v.id,
              title: v.type,
              severity: v.severity,
              description: v.description,
              endpointId: v.location,
              evidence: v.evidence || 'Detected during automated scan',
              remediation: getRemediation(v.type)
            }));

            setState(prev => ({
              ...prev,
              vulnerabilities: newVulns,
              phase: AgentPhase.TESTING
            }));

            if (backendVulns.length > 0) {
              log(`Found ${backendVulns.length} vulnerabilities`, 'warning');
              backendVulns.forEach((v: any) => {
                log(`${v.severity}: ${v.type} at ${v.location}`, 'warning');
              });
            } else {
              log('No vulnerabilities detected', 'success');
            }
          } else {
            log('Failed to fetch vulnerabilities', 'error');
          }
        } catch (error) {
          log('Error fetching vulnerabilities', 'error');
        }

        await new Promise(r => setTimeout(r, STEP_DELAY_MS));
        // Force re-render to check phase transition
        setTick(t => t + 1);
        return;
      }

      // 4. TESTING PHASE
      if (state.phase === AgentPhase.TESTING) {
        // Backend has already done vulnerability detection
        // Skip simulated testing and transition to finished state
        log('Testing complete. Scan finished.', 'success');
        setState(prev => ({ ...prev, phase: AgentPhase.FINISHED }));
        return;
      }
    };

    runAgentLoop();
  }, [state.phase, state.scanId, state.endpoints, state.targetUrl, credentials, log, tick]);


  const startMission = () => {
    setState(prev => ({ ...prev, phase: AgentPhase.AUTHENTICATING }));
  };

  const downloadReport = async () => {
    if (!state.scanId) return;

    try {
      const url = `http://localhost:3000/api/scan/${state.scanId}/report`;
      const response = await fetch(url);

      if (response.ok) {
        const blob = await response.blob();
        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = `security-report-${state.scanId}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(downloadUrl);
        log('Report downloaded successfully.', 'success');
      } else {
        log('Failed to download report.', 'error');
      }
    } catch (error) {
      log('Error downloading report.', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 p-4 md:p-8 flex flex-col gap-6">
      {/* Header */}
      <header className="flex justify-between items-center border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-cyan-400 tracking-tight">AutoSec Explorer</h1>
          <p className="text-sm text-slate-500">Autonomous Authenticated Web Security Exploration & Testing System</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right hidden md:block">
            <div className="text-xs text-slate-400">Agent Status</div>
            <div className={`text-sm font-bold ${state.phase === AgentPhase.IDLE ? 'text-slate-500' :
              state.phase === AgentPhase.FINISHED ? 'text-emerald-400' : 'text-amber-400 animate-pulse'
              }`}>
              {state.phase}
            </div>
          </div>
          <button
            onClick={startMission}
            disabled={state.phase !== AgentPhase.IDLE}
            className="bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-800 disabled:text-slate-600 text-white px-6 py-2 rounded-md font-bold transition-all shadow-[0_0_15px_rgba(8,145,178,0.5)]"
          >
            {state.phase === AgentPhase.IDLE ? 'INITIALIZE MISSION' : 'MISSION IN PROGRESS'}
          </button>
          {state.phase === AgentPhase.FINISHED && state.scanId && (
            <button
              onClick={downloadReport}
              className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-2 rounded-md font-bold transition-all shadow-[0_0_15px_rgba(16,185,129,0.5)]"
            >
              DOWNLOAD REPORT
            </button>
          )}
        </div>
      </header>

      {/* Main Grid */}
      <main className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full flex-grow">

        {/* Left Col: Config & Map */}
        <div className="flex flex-col gap-6">

          {/* Input Panel */}
          <div className="bg-slate-900 border border-slate-800 rounded-md p-4">
            <h3 className="text-sm font-bold text-slate-400 mb-4 uppercase tracking-wider">Target Configuration</h3>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-slate-500">Target URL</label>
                <input
                  disabled={state.phase !== AgentPhase.IDLE}
                  value={state.targetUrl}
                  onChange={e => setState({ ...state, targetUrl: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-sm text-slate-300 font-mono"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-slate-500">Username</label>
                  <input
                    value={credentials.username}
                    onChange={e => setCredentials({ ...credentials, username: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-sm text-slate-300 font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-500">Password</label>
                  <input
                    type="password"
                    value={credentials.password}
                    onChange={e => setCredentials({ ...credentials, password: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-sm text-slate-300 font-mono"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Attack Surface Graph */}
          <div className="flex-grow flex flex-col">
            <h3 className="text-sm font-bold text-slate-400 mb-2 uppercase tracking-wider flex justify-between">
              <span>Attack Surface Map</span>
              <span className="text-cyan-500">{state.endpoints.length} Nodes</span>
            </h3>
            <NetworkGraph endpoints={state.endpoints} />
          </div>

        </div>

        {/* Center Col: Logs/Terminal */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div className="flex-grow flex flex-col">
            <h3 className="text-sm font-bold text-slate-400 mb-2 uppercase tracking-wider">Agent Terminal</h3>
            <Terminal logs={state.logs} />
          </div>

          <div className="flex-grow flex flex-col">
            <h3 className="text-sm font-bold text-slate-400 mb-2 uppercase tracking-wider flex justify-between">
              <span>Security Findings</span>
              <span className="text-red-500">{state.vulnerabilities.length} Critical</span>
            </h3>
            <VulnerabilityReport vulnerabilities={state.vulnerabilities} />
          </div>
        </div>

      </main>

      <footer className="text-center text-xs text-slate-600 border-t border-slate-800 pt-4">
        <p>AutoSec Explorer v1.0.0 • Powered by Google Gemini 3 • Authorized Testing Only</p>
      </footer>
    </div>
  );
}
