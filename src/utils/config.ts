import { config } from 'dotenv';
import { BotConfig } from '../types';

// Load environment variables
config();

export const getConfig = (): BotConfig => {
  const requiredEnvVars = ['TELEGRAM_BOT_TOKEN', 'TELEGRAM_CHAT_ID'];
  
  // Check required environment variables
  for (const envVar of requiredEnvVars) {
    if (!process.env[envVar]) {
      throw new Error(`Missing required environment variable: ${envVar}`);
    }
  }

  return {
    telegram: {
      token: process.env.TELEGRAM_BOT_TOKEN!,
      chatId: process.env.TELEGRAM_CHAT_ID!,
    },
    alert: {
      thresholdPercent: parseFloat(process.env.ALERT_THRESHOLD_PERCENT || '5'),
      checkIntervalMs: parseInt(process.env.CHECK_INTERVAL_MS || '60000'),
      cooldownMinutes: parseInt(process.env.COOLDOWN_MINUTES || '10'),
    },
    api: {
      baseUrl: process.env.OWOCKIBOT_API_BASE_URL || 'https://www.owockibot.xyz/api',
      customUrl: process.env.CUSTOM_API_URL,
    },
    logging: {
      level: process.env.LOG_LEVEL || 'info',
      file: process.env.LOG_FILE,
    },
  };
};

export const config = getConfig();