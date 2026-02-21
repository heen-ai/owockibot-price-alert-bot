# Owockibot Price Alert Telegram Bot

A professional Telegram bot that monitors the owockibot/ETH ratio and sends alerts when price moves >5% in 1 hour.

## Features

- 🚨 **Real-time Price Monitoring**: Continuously monitors owockibot/ETH ratio
- 📊 **Smart Alert System**: Alerts when price moves >5% in 1 hour
- 🔧 **Configurable Thresholds**: Easy to adjust alert sensitivity  
- 📝 **Comprehensive Logging**: Full activity logging for monitoring
- 🛡️ **Error Resilience**: Robust error handling and recovery
- 🚀 **Production Ready**: Designed for reliable 24/7 operation

## Quick Start

### Prerequisites

- Node.js 18+
- Telegram Bot Token (from [@BotFather](https://t.me/BotFather))
- Chat ID for alerts

### Installation

```bash
git clone https://github.com/your-repo/owockibot-price-alert-bot
cd owockibot-price-alert-bot
npm install
```

### Configuration

1. Copy `.env.example` to `.env`
2. Fill in your configuration:

```env
TELEGRAM_BOT_TOKEN=your_bot_token_here
TELEGRAM_CHAT_ID=your_chat_id_here
ALERT_THRESHOLD_PERCENT=5
CHECK_INTERVAL_MS=60000
LOG_LEVEL=info
```

### Running

```bash
# Development
npm run dev

# Production
npm start

# With PM2 (recommended for production)
npm install -g pm2
pm2 start ecosystem.config.js
```

## API Integration

The bot automatically discovers and connects to the owockibot ratio tracking API. It supports multiple endpoint formats and includes fallback mechanisms.

### Supported API Endpoints

- Primary: `https://www.owockibot.xyz/api/ratio-tracker`
- Alternative discovery methods included
- Custom endpoint configuration supported

## Architecture

### Core Components

- **PriceMonitor**: Fetches and tracks ratio data
- **AlertManager**: Manages alert logic and thresholds  
- **TelegramBot**: Handles Telegram API communication
- **Logger**: Comprehensive logging system
- **Config**: Environment-based configuration

### Alert Logic

1. Fetches current owockibot/ETH ratio every minute
2. Compares with ratio from 1 hour ago
3. Calculates percentage change
4. Sends alert if change exceeds threshold
5. Includes cooldown to prevent spam

## Commands

Send these commands to the bot in Telegram:

- `/start` - Initialize bot and get welcome message
- `/status` - Check current price and bot status
- `/config` - View current configuration
- `/help` - Show available commands

## Deployment

### Docker (Recommended)

```bash
docker build -t owockibot-bot .
docker run -d --env-file .env --name owockibot-bot owockibot-bot
```

### Traditional VPS

```bash
npm install -g pm2
pm2 start ecosystem.config.js
pm2 startup
pm2 save
```

### Vercel/Railway

Compatible with serverless deployment platforms. See deployment guides in `/docs`.

## Development

### Scripts

```bash
npm run dev          # Development with hot reload
npm test             # Run test suite
npm run lint         # ESLint checking
npm run build        # Production build
npm start            # Production start
```

### Testing

```bash
# Unit tests
npm test

# Integration tests
npm run test:integration

# Test coverage
npm run test:coverage
```

## Configuration Options

| Variable | Description | Default |
|----------|-------------|---------|
| `TELEGRAM_BOT_TOKEN` | Bot token from BotFather | Required |
| `TELEGRAM_CHAT_ID` | Chat ID for alerts | Required |
| `ALERT_THRESHOLD_PERCENT` | Price change threshold | 5 |
| `CHECK_INTERVAL_MS` | Check frequency in ms | 60000 |
| `COOLDOWN_MINUTES` | Alert cooldown period | 10 |
| `LOG_LEVEL` | Logging level | info |
| `CUSTOM_API_URL` | Custom API endpoint | Auto-discover |

## Monitoring & Logs

- Comprehensive logging with configurable levels
- Health check endpoint available
- Prometheus metrics ready
- Error notifications to admin chat

## Contributing

1. Fork the repository
2. Create feature branch
3. Add tests for new functionality
4. Ensure all tests pass
5. Submit pull request

## License

MIT License - see LICENSE file for details

## Support

- 📖 Documentation: [docs/](./docs/)
- 🐛 Issues: GitHub Issues
- 💬 Community: [Telegram Group](https://t.me/owockibot_community)

---

Built with ❤️ for the owockibot ecosystem