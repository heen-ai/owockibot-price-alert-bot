# Deployment Guide for Owockibot Price Alert Telegram Bot

This guide provides detailed instructions on how to deploy your Owockibot Price Alert Telegram Bot to various environments, ensuring high availability and reliability.

## 1. Obtain Telegram Bot Token and Chat ID

Before deployment, you need a Telegram Bot Token and the Chat ID where you want to receive alerts.

1.  **Get Bot Token:**
    *   Open Telegram and search for `@BotFather`.
    *   Send `/newbot` to BotFather.
    *   Follow the prompts to choose a name and username for your bot.
    *   BotFather will provide you with an HTTP API token (e.g., `123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11`). Keep this token secure!

2.  **Get Chat ID:**
    *   Start a chat with your new bot in Telegram.
    *   Send any message to your bot.
    *   Open your web browser and navigate to `https://api.telegram.org/bot<YOUR_BOT_TOKEN>/getUpdates` (replace `<YOUR_BOT_TOKEN>` with your actual bot token).
    *   Look for a JSON object in the response. The `chat` object will contain an `id` field. This is your `TELEGRAM_CHAT_ID`.

## 2. Configure Environment Variables

The bot uses environment variables for configuration. Create a `.env` file based on `.env.example`.

```bash
cd /path/to/your/owockibot-price-alert-bot
cp .env.example .env
```

Edit the `.env` file with your specific values:

```env
# Telegram Bot Configuration
TELEGRAM_BOT_TOKEN=your_bot_token_from_botfather
TELEGRAM_CHAT_ID=your_chat_id_for_alerts

# Alert Configuration  
ALERT_THRESHOLD_PERCENT=5 # e.g., 5 for 5% change
CHECK_INTERVAL_MS=60000   # e.g., 60000 for 1 minute
COOLDOWN_MINUTES=10       # e.g., 10 minutes cooldown after an alert

# API Configuration
OWOCKIBOT_API_BASE_URL=https://www.owockibot.xyz/api # Primary API base URL
CUSTOM_API_URL=                            # Optional: Override/add custom API endpoint for ratio data

# Logging Configuration
LOG_LEVEL=info # error, warn, info, debug
LOG_FILE=logs/bot.log # Optional: path to log file

# Development Configuration (set to production for deployments)
NODE_ENV=production
```

## 3. Deployment Options

### A. Docker (Recommended for Production)

Docker provides a consistent and isolated environment for your bot.

1.  **Build the Docker Image:**
    ```bash
    docker build -t owockibot-bot .
    ```

2.  **Run the Docker Container:**
    Mount your `.env` file to provide configuration securely.
    ```bash
    docker run -d --restart=always --env-file .env --name owockibot-bot owockibot-bot
    ```

    *   `--restart=always`: Ensures the bot restarts automatically if it crashes or the host restarts.
    *   `--env-file .env`: Loads environment variables from your local `.env` file into the container.

3.  **Verify Running Container:**
    ```bash
    docker ps
    docker logs owockibot-bot
    ```

### B. PM2 (Process Manager for Node.js Applications)

PM2 is a production process manager for Node.js applications with a built-in load balancer.

1.  **Install PM2 (if not already installed):**
    ```bash
    npm install -g pm2
    ```

2.  **Install Dependencies & Build:**
    ```bash
    npm install
    npm run build
    ```

3.  **Start the Bot with PM2:**
    Use the provided `ecosystem.config.js` file.
    ```bash
    pm2 start ecosystem.config.js --env production
    ```

4.  **Enable PM2 to Start on Boot:**
    ```bash
    pm2 startup
    pm2 save
    ```

5.  **Monitor with PM2:**
    ```bash
    pm2 monit
    pm2 logs owockibot-price-alert-bot
    ```

### C. Vercel (for Serverless / Demo Deployment)

Vercel is ideal for quickly deploying serverless functions and web applications. While primarily for web, you can adapt the bot logic to run as a serverless function triggered by a cron job or webhook.

**Note:** Direct polling (`bot.polling: true`) is not suitable for serverless environments. You would need to adapt the bot to receive updates via webhooks or run the monitoring logic as a scheduled serverless function.

1.  **Configure `vercel.json` (Example for a scheduled function):**
    ```json
    {
      "version": 2,
      "builds": [
        { "src": "src/api/monitor.ts", "use": "@vercel/node" }
      ],
      "routes": [
        { "src": "/api/monitor", "dest": "src/api/monitor.ts" }
      ],
      "crons": [
        { "path": "/api/monitor", "schedule": "0 * * * *" } // Run every hour
      ]
    }
    ```
    *   You would need to refactor the `PriceMonitor` to be a standalone serverless function.
    *   The Telegram message sending would happen within this triggered function.

2.  **Deploy from Git:**
    Connect your GitHub repository to Vercel and deploy. Ensure your environment variables are configured in Vercel's project settings.

### D. Railway (for Managed Container Deployment)

Railway is a platform that simplifies the deployment of applications, often using Docker under the hood.

1.  **Connect GitHub Repository:**
    *   Go to Railway and connect your GitHub repository.
    *   Railway will automatically detect your `Dockerfile` and `package.json`.

2.  **Configure Environment Variables:**
    *   In your Railway project settings, add the environment variables from your `.env` file.

3.  **Deploy:**
    *   Railway will build and deploy your Docker image automatically.
    *   It will keep your bot running and restart it if needed.

## 4. Post-Deployment Verification

1.  **Send `/start` command:** In your Telegram chat with the bot, send `/start` to verify it's responsive.
2.  **Check logs:** Monitor your deployment logs (Docker logs, PM2 logs, Railway logs) for any errors.
3.  **Observe for alerts:** Ensure alerts are sent as expected when the price threshold is crossed.

## 5. Maintenance

- **Monitor Logs:** Regularly check logs for errors or unexpected behavior.
- **Update Dependencies:** Keep `node_modules` up to date with `npm update`.
- **Version Control:** Use Git for all code changes and deployments.
- **Security:** Ensure your bot token and chat IDs are kept confidential and not exposed publicly.