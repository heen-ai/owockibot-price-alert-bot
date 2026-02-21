import TelegramBot from 'node-telegram-bot-api';
import { PriceAlert } from '../types';
import { PriceMonitor } from './monitor';
import { logger } from '../utils/logger';
import { config } from '../utils/config';

export class TelegramBotService {
  private bot: TelegramBot;
  private monitor: PriceMonitor;

  constructor(monitor: PriceMonitor) {
    this.monitor = monitor;
    this.bot = new TelegramBot(config.telegram.token, { polling: true });
    
    this.setupEventHandlers();
    this.setupCommands();
    
    logger.info('Telegram bot initialized');
  }

  private setupEventHandlers(): void {
    this.bot.on('error', (error) => {
      logger.error('Telegram bot error', {
        error: error.message,
        code: error.code,
      });
    });

    this.bot.on('polling_error', (error) => {
      logger.error('Telegram polling error', {
        error: error.message,
        code: error.code,
      });
    });

    // Listen for price alerts from monitor
    this.monitor.on('priceAlert', (alert: PriceAlert) => {
      this.sendPriceAlert(alert).catch(error => {
        logger.error('Failed to send price alert', {
          error: error.message,
        });
      });
    });
  }

  private setupCommands(): void {
    this.bot.setMyCommands([
      { command: 'start', description: 'Start the bot and get welcome message' },
      { command: 'status', description: 'Get current price and bot status' },
      { command: 'config', description: 'View current configuration' },
      { command: 'health', description: 'Check bot health status' },
      { command: 'help', description: 'Show available commands' },
    ]);

    this.bot.onText(/\/start/, (msg) => this.handleStart(msg));
    this.bot.onText(/\/status/, (msg) => this.handleStatus(msg));
    this.bot.onText(/\/config/, (msg) => this.handleConfig(msg));
    this.bot.onText(/\/health/, (msg) => this.handleHealth(msg));
    this.bot.onText(/\/help/, (msg) => this.handleHelp(msg));
  }

  private async handleStart(msg: TelegramBot.Message): Promise<void> {
    const chatId = msg.chat.id;
    
    const welcomeMessage = `
🤖 *Owockibot Price Alert Bot*

Welcome! I monitor the owockibot/ETH ratio and send alerts when the price moves significantly.

📊 *Current Configuration:*
• Alert threshold: ${config.alert.thresholdPercent}%
• Check interval: ${config.alert.checkIntervalMs / 1000}s
• Cooldown: ${config.alert.cooldownMinutes} minutes

🚀 *Commands:*
/status - Current price and status
/config - View configuration  
/health - Bot health check
/help - Show this help

The bot is now monitoring prices and will send alerts to the configured chat when significant price movements occur.
    `;

    await this.bot.sendMessage(chatId, welcomeMessage, { parse_mode: 'Markdown' });
    
    logger.info('Start command handled', { chatId, userId: msg.from?.id });
  }

  private async handleStatus(msg: TelegramBot.Message): Promise<void> {
    const chatId = msg.chat.id;
    
    try {
      const stats = this.monitor.getStats();
      const currentRatio = stats.currentRatio;
      
      let message = '📊 *Bot Status*\\n\\n';
      
      if (currentRatio) {
        message += `💱 *Current Ratio:* \\`${currentRatio.toFixed(8)}\\` OWOCKI/ETH\\n`;
      } else {
        message += `💱 *Current Ratio:* _Not available_\\n`;
      }
      
      message += `📈 *Price Data Points:* ${stats.historySize}\\n`;
      message += `🟢 *Health:* ${stats.health.status}\\n`;
      message += `⏰ *Uptime:* ${Math.floor(stats.health.uptime / 1000 / 60)} minutes\\n`;
      message += `❌ *Error Count:* ${stats.health.errorCount}\\n`;
      
      if (stats.health.lastSuccessfulFetch > 0) {
        const lastFetchMinutes = Math.floor((Date.now() - stats.health.lastSuccessfulFetch) / 1000 / 60);
        message += `🔄 *Last Update:* ${lastFetchMinutes} minutes ago\\n`;
      }

      await this.bot.sendMessage(chatId, message, { parse_mode: 'MarkdownV2' });
    } catch (error) {
      logger.error('Status command error', { error: error instanceof Error ? error.message : 'Unknown' });
      await this.bot.sendMessage(chatId, '❌ Error getting status information');
    }
    
    logger.info('Status command handled', { chatId });
  }

  private async handleConfig(msg: TelegramBot.Message): Promise<void> {
    const chatId = msg.chat.id;
    
    const configMessage = `
⚙️ *Bot Configuration*

🎯 *Alert Settings:*
• Threshold: ${config.alert.thresholdPercent}%
• Check Interval: ${config.alert.checkIntervalMs / 1000} seconds
• Cooldown: ${config.alert.cooldownMinutes} minutes

🔗 *API Settings:*
• Base URL: ${config.api.baseUrl}
${config.api.customUrl ? `• Custom URL: ${config.api.customUrl}` : ''}

📱 *Telegram Settings:*
• Alert Chat ID: ${config.telegram.chatId}

📝 *Logging:*
• Level: ${config.logging.level}
${config.logging.file ? `• File: ${config.logging.file}` : ''}
    `;

    await this.bot.sendMessage(chatId, configMessage, { parse_mode: 'Markdown' });
    
    logger.info('Config command handled', { chatId });
  }

  private async handleHealth(msg: TelegramBot.Message): Promise<void> {
    const chatId = msg.chat.id;
    
    const health = this.monitor.getHealthCheck();
    const status = health.status === 'healthy' ? '🟢' : '🔴';
    
    const healthMessage = `
${status} *Health Check*

Status: *${health.status.toUpperCase()}*
Uptime: ${Math.floor(health.uptime / 1000 / 60)} minutes
Errors: ${health.errorCount}
Last Update: ${health.lastSuccessfulFetch > 0 ? 
  `${Math.floor((Date.now() - health.lastSuccessfulFetch) / 1000 / 60)} minutes ago` : 
  'Never'}
    `;

    await this.bot.sendMessage(chatId, healthMessage, { parse_mode: 'Markdown' });
    
    logger.info('Health command handled', { chatId });
  }

  private async handleHelp(msg: TelegramBot.Message): Promise<void> {
    const chatId = msg.chat.id;
    
    const helpMessage = `
🤖 *Owockibot Price Alert Bot Help*

*Commands:*
/start - Initialize bot and show welcome
/status - Current price and bot status  
/config - View configuration settings
/health - Check bot health and connectivity
/help - Show this help message

*Features:*
🚨 Automatic price alerts when owockibot/ETH ratio moves >${config.alert.thresholdPercent}%
📊 Continuous price monitoring every ${config.alert.checkIntervalMs / 1000} seconds
🛡️ Smart cooldown system to prevent spam
📈 Historical price tracking
🔍 Automatic API endpoint discovery

*Alert Format:*
When a significant price movement is detected, you'll receive a detailed alert with:
• Current and previous ratio
• Percentage change
• Direction of movement
• Timestamp

For support or issues, check the bot logs or contact the administrator.
    `;

    await this.bot.sendMessage(chatId, helpMessage, { parse_mode: 'Markdown' });
    
    logger.info('Help command handled', { chatId });
  }

  private async sendPriceAlert(alert: PriceAlert): Promise<void> {
    const emoji = alert.direction === 'up' ? '🚀📈' : '🔻📉';
    const direction = alert.direction === 'up' ? 'UP' : 'DOWN';
    const change = alert.percentChange.toFixed(2);
    
    const alertMessage = `
${emoji} *PRICE ALERT* ${emoji}

🎯 *owockibot/ETH Ratio ${direction} ${Math.abs(parseFloat(change))}%*

📊 *Details:*
• Previous: \\`${alert.previousRatio.toFixed(8)}\\` OWOCKI/ETH
• Current: \\`${alert.currentRatio.toFixed(8)}\\` OWOCKI/ETH
• Change: *${change}%*
• Time: ${new Date(alert.timestamp).toLocaleString()}

${alert.direction === 'up' ? '🟢' : '🔴'} *Price is moving ${direction}*
    `;

    try {
      await this.bot.sendMessage(config.telegram.chatId, alertMessage, { 
        parse_mode: 'MarkdownV2',
        disable_notification: false 
      });
      
      logger.info('Price alert sent successfully', {
        direction: alert.direction,
        change: alert.percentChange,
        currentRatio: alert.currentRatio,
      });
    } catch (error) {
      logger.error('Failed to send price alert', {
        error: error instanceof Error ? error.message : 'Unknown error',
        alert,
      });
    }
  }

  async stop(): Promise<void> {
    logger.info('Stopping Telegram bot');
    await this.bot.stopPolling();
  }
}