export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

export interface ServerHealthData {
  service: string;
  version: string;
  status: 'ok';
  environment: string;
  uptimeSeconds: number;
  nodeVersion: string;
}

export interface DatabaseHealthData {
  connected: boolean;
  configured: boolean;
  latencyMs?: number;
  error?: string;
}
