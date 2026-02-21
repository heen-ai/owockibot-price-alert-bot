module.exports = {
  apps: [{
    name: 'owockibot-price-alert-bot',
    script: 'dist/index.js',
    instances: 1, // Single instance for this type of bot
    exec_mode: 'fork',
    
    // Environment
    env: {
      NODE_ENV: 'production',
      PORT: 3000,
    },
    
    // Logging
    log_file: 'logs/combined.log',
    out_file: 'logs/out.log',
    error_file: 'logs/error.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    
    // Restart policy
    restart_delay: 4000,
    max_restarts: 10,
    min_uptime: '10s',
    
    // Resource limits
    max_memory_restart: '500M',
    
    // Health monitoring
    watch: false,
    ignore_watch: ['node_modules', 'logs', '.git'],
    
    // Advanced features
    kill_timeout: 5000,
    shutdown_with_message: true,
    
    // Auto restart on specific exit codes
    autorestart: true,
    
    // Cron restart (optional - restart daily at 3 AM)
    cron_restart: '0 3 * * *',
    
    // Merge logs from different processes
    merge_logs: true,
    
    // Enable source map support
    source_map_support: false,
    
    // Instance variable available in the app
    instance_var: 'INSTANCE_ID',
  }],

  deploy: {
    production: {
      user: 'deployer',
      host: 'your-server.com',
      ref: 'origin/main',
      repo: 'https://github.com/your-repo/owockibot-price-alert-bot.git',
      path: '/var/www/owockibot-price-alert-bot',
      'pre-deploy-local': '',
      'post-deploy': 'npm install && npm run build && pm2 reload ecosystem.config.js --env production',
      'pre-setup': ''
    }
  }
};