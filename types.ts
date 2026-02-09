export enum AgentPhase {
  IDLE = 'IDLE',
  AUTHENTICATING = 'AUTHENTICATING',
  EXPLORING = 'EXPLORING',
  ANALYZING = 'ANALYZING',
  TESTING = 'TESTING',
  REPORTING = 'REPORTING',
  FINISHED = 'FINISHED'
}

export interface LogEntry {
  id: string;
  timestamp: number;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error' | 'action';
  phase: AgentPhase;
}

export interface Endpoint {
  id: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  url: string;
  type: 'page' | 'api';
  discoveredAt: number;
  riskScore: number; // 0-100
  status: 'discovered' | 'analyzed' | 'tested';
  params?: string[];
}

export interface Vulnerability {
  id: string;
  title: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';
  description: string;
  endpointId: string;
  evidence: string;
  remediation: string;
}

export interface AgentState {
  phase: AgentPhase;
  logs: LogEntry[];
  endpoints: Endpoint[];
  vulnerabilities: Vulnerability[];
  currentTask: string | null;
  targetUrl: string;
  scanId: string | null;
}
