export interface PriceData {
  owockibot_eth_ratio: number;
  timestamp: number;
  source: string;
}

export interface AlertConfig {
  thresholdPercent: number;
  checkIntervalMs: number;
  cooldownMinutes: number;
}

export interface BotConfig {
  telegram: {
    token: string;
    chatId: string;
  };
  alert: AlertConfig;
  api: {
    baseUrl: string;
    customUrl?: string;
  };
  logging: {
    level: string;
    file?: string;
  };
}

export interface PriceAlert {
  currentRatio: number;
  previousRatio: number;
  percentChange: number;
  direction: 'up' | 'down';
  timestamp: number;
}

export interface ApiEndpoint {
  url: string;
  method: 'GET' | 'POST';
  headers?: Record<string, string>;
}

export interface HealthCheck {
  status: 'healthy' | 'unhealthy';
  lastCheck: number;
  lastSuccessfulFetch: number;
  errorCount: number;
  uptime: number;
}

export type LogLevel = 'error' | 'warn' | 'info' | 'debug';