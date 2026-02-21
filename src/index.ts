#!/usr/bin/env node

import { PriceMonitor } from './services/monitor';
import { TelegramBotService } from './services/telegram';
import { logger } from './utils/logger';
import { config } from './utils/config';

class OwockibotPriceAlertBot {
  private monitor!: PriceMonitor;
  private telegramBot!: TelegramBotService;
  private isShuttingDown = false;

  constructor() {
    this.setupProcessHandlers();
  }

  private setupProcessHandlers(): void {
    process.on('SIGTERM', () => this.gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => this.gracefulShutdown('SIGINT'));
    process.on('unhandledRejection', (reason, promise) => {
      logger.error('Unhandled Promise Rejection', {
        reason: reason instanceof Error ? reason.message : String(reason),
        stack: reason instanceof Error ? reason.stack : undefined,
        promise: String(promise),
      });
    });
    process.on('uncaughtException', (error) => {
      logger.error('Uncaught Exception', {
        message: error.message,
        stack: error.stack,
      });
      process.exit(1);
    });
  }

  async start(): Promise<void> {
    try {
      logger.info('Starting Owockibot Price Alert Bot', {
        version: '1.0.0',
        nodeVersion: process.version,
        platform: process.platform,
        config: {
          threshold: config.alert.thresholdPercent,
          interval: config.alert.checkIntervalMs,
          cooldown: config.alert.cooldownMinutes,
        },
      });

      // Validate configuration
      this.validateConfig();

      // Initialize services
      logger.info('Initializing price monitor...');
      this.monitor = new PriceMonitor();

      logger.info('Initializing Telegram bot...');
      this.telegramBot = new TelegramBotService(this.monitor);

      // Start monitoring
      logger.info('Starting price monitoring...');
      await this.monitor.start();

      logger.info('🚀 Bot is now running and monitoring prices!');
      logger.info(`📱 Telegram bot ready - send /start to interact`);
      logger.info(`🎯 Alert threshold: ${config.alert.thresholdPercent}%`);
      logger.info(`⏱️ Check interval: ${config.alert.checkIntervalMs / 1000}s`);
      
      // Keep the process alive
      this.keepAlive();
      
    } catch (error) {
      logger.error('Failed to start bot', {
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
      });
      process.exit(1);
    }
  }

  private validateConfig(): void {
    const errors: string[] = [];

    if (!config.telegram.token) {
      errors.push('TELEGRAM_BOT_TOKEN is required');
    }

    if (!config.telegram.chatId) {
      errors.push('TELEGRAM_CHAT_ID is required');
    }

    if (config.alert.thresholdPercent <= 0 || config.alert.thresholdPercent > 100) {
      errors.push('ALERT_THRESHOLD_PERCENT must be between 0 and 100');
    }

    if (config.alert.checkIntervalMs < 1000) {
      errors.push('CHECK_INTERVAL_MS must be at least 1000 (1 second)');
    }

    if (config.alert.cooldownMinutes < 0) {
      errors.push('COOLDOWN_MINUTES must be non-negative');
    }

    if (errors.length > 0) {
      logger.error('Configuration validation failed', { errors });
      throw new Error(`Configuration errors: ${errors.join(', ')}`);
    }

    logger.info('Configuration validated successfully');
  }

  private keepAlive(): void {
    // Set up periodic health logging
    const healthCheckInterval = setInterval(() => {
      if (this.isShuttingDown) {
        clearInterval(healthCheckInterval);
        return;
      }

      const health = this.monitor.getHealthCheck();
      const stats = this.monitor.getStats();
      
      logger.debug('Health check', {
        status: health.status,
        currentRatio: stats.currentRatio,
        historySize: stats.historySize,
        uptime: Math.floor(health.uptime / 1000 / 60),
        errorCount: health.errorCount,
      });
      
      if (health.status === 'unhealthy') {
        logger.warn('Bot health is unhealthy', {
          lastSuccessfulFetch: health.lastSuccessfulFetch,
          errorCount: health.errorCount,
        });
      }
    }, 5 * 60 * 1000); // Every 5 minutes
  }

  private async gracefulShutdown(signal: string): Promise<void> {
    if (this.isShuttingDown) {
      logger.warn('Shutdown already in progress, forcing exit...');
      process.exit(1);
    }

    this.isShuttingDown = true;
    logger.info(`Received ${signal}, shutting down gracefully...`);

    try {
      if (this.monitor) {
        logger.info('Stopping price monitor...');
        this.monitor.stop();
      }

      if (this.telegramBot) {
        logger.info('Stopping Telegram bot...');
        await this.telegramBot.stop();
      }

      logger.info('Graceful shutdown completed');
      process.exit(0);
    } catch (error) {
      logger.error('Error during graceful shutdown', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      process.exit(1);
    }
  }
}

// Start the bot if this file is run directly
if (require.main === module) {
  const bot = new OwockibotPriceAlertBot();
  bot.start().catch((error) => {
    console.error('Failed to start bot:', error);
    process.exit(1);
  });
}

export { OwockibotPriceAlertBot };