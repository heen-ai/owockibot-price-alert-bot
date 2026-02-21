import { PriceData, PriceAlert, HealthCheck } from '../types';
import { OwockibotApiService } from './api';
import { logger } from '../utils/logger';
import { config } from '../utils/config';

export class PriceMonitor {
  private priceHistory: PriceData[] = [];
  private lastAlertTime = 0;
  private apiService: OwockibotApiService;
  private isRunning = false;
  private startTime = Date.now();
  private errorCount = 0;
  private lastSuccessfulFetch = 0;

  constructor() {
    this.apiService = new OwockibotApiService();
  }

  async start(): Promise<void> {
    if (this.isRunning) {
      logger.warn('Price monitor is already running');
      return;
    }

    logger.info('Starting price monitor', {
      checkInterval: config.alert.checkIntervalMs,
      threshold: config.alert.thresholdPercent,
      cooldown: config.alert.cooldownMinutes,
    });

    this.isRunning = true;
    this.scheduleNextCheck();
  }

  stop(): void {
    logger.info('Stopping price monitor');
    this.isRunning = false;
  }

  private scheduleNextCheck(): void {
    if (!this.isRunning) return;

    setTimeout(async () => {
      try {
        await this.checkPrice();
      } catch (error) {
        this.errorCount++;
        logger.error('Price check failed', {
          error: error instanceof Error ? error.message : 'Unknown error',
          errorCount: this.errorCount,
        });
      }
      
      this.scheduleNextCheck();
    }, config.alert.checkIntervalMs);
  }

  private async checkPrice(): Promise<void> {
    try {
      const currentPriceData = await this.apiService.getPriceData();
      this.priceHistory.push(currentPriceData);
      this.lastSuccessfulFetch = Date.now();
      
      // Keep only last 24 hours of data (assuming 1-minute intervals)
      const maxHistorySize = 24 * 60;
      if (this.priceHistory.length > maxHistorySize) {
        this.priceHistory = this.priceHistory.slice(-maxHistorySize);
      }

      logger.debug('Price data fetched', {
        ratio: currentPriceData.owockibot_eth_ratio,
        historySize: this.priceHistory.length,
      });

      // Check for alerts
      const alert = this.checkForAlert(currentPriceData);
      if (alert) {
        await this.handleAlert(alert);
      }
    } catch (error) {
      this.errorCount++;
      logger.error('Failed to check price', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  private checkForAlert(currentData: PriceData): PriceAlert | null {
    // Need at least 1 hour of data
    const oneHourAgo = currentData.timestamp - (60 * 60 * 1000);
    const historicalData = this.priceHistory.find(data => 
      Math.abs(data.timestamp - oneHourAgo) < (5 * 60 * 1000) // Within 5 minutes
    );

    if (!historicalData) {
      logger.debug('Not enough historical data for alert check');
      return null;
    }

    const percentChange = ((currentData.owockibot_eth_ratio - historicalData.owockibot_eth_ratio) / 
                          historicalData.owockibot_eth_ratio) * 100;

    const absChange = Math.abs(percentChange);

    if (absChange >= config.alert.thresholdPercent) {
      // Check cooldown
      const cooldownMs = config.alert.cooldownMinutes * 60 * 1000;
      if (Date.now() - this.lastAlertTime < cooldownMs) {
        logger.debug('Alert suppressed due to cooldown', {
          percentChange,
          timeSinceLastAlert: Date.now() - this.lastAlertTime,
          cooldownMs,
        });
        return null;
      }

      return {
        currentRatio: currentData.owockibot_eth_ratio,
        previousRatio: historicalData.owockibot_eth_ratio,
        percentChange,
        direction: percentChange > 0 ? 'up' : 'down',
        timestamp: currentData.timestamp,
      };
    }

    return null;
  }

  private async handleAlert(alert: PriceAlert): Promise<void> {
    this.lastAlertTime = Date.now();
    
    logger.info('Price alert triggered', {
      direction: alert.direction,
      percentChange: alert.percentChange,
      currentRatio: alert.currentRatio,
      previousRatio: alert.previousRatio,
    });

    // Emit event for telegram bot to handle
    this.emit('priceAlert', alert);
  }

  // Simple event emitter for alerts
  private listeners: { [event: string]: Function[] } = {};

  on(event: string, listener: Function): void {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event]!.push(listener);
  }

  private emit(event: string, data: any): void {
    const eventListeners = this.listeners[event];
    if (eventListeners) {
      eventListeners.forEach(listener => {
        try {
          listener(data);
        } catch (error) {
          logger.error('Event listener error', {
            event,
            error: error instanceof Error ? error.message : 'Unknown error',
          });
        }
      });
    }
  }

  getCurrentRatio(): number | null {
    if (this.priceHistory.length === 0) return null;
    return this.priceHistory[this.priceHistory.length - 1]!.owockibot_eth_ratio;
  }

  getHealthCheck(): HealthCheck {
    const now = Date.now();
    const isHealthy = now - this.lastSuccessfulFetch < 5 * 60 * 1000; // 5 minutes

    return {
      status: isHealthy ? 'healthy' : 'unhealthy',
      lastCheck: now,
      lastSuccessfulFetch: this.lastSuccessfulFetch,
      errorCount: this.errorCount,
      uptime: now - this.startTime,
    };
  }

  getStats() {
    const currentRatio = this.getCurrentRatio();
    const health = this.getHealthCheck();
    
    return {
      currentRatio,
      historySize: this.priceHistory.length,
      health,
      config: {
        threshold: config.alert.thresholdPercent,
        interval: config.alert.checkIntervalMs,
        cooldown: config.alert.cooldownMinutes,
      },
    };
  }
}