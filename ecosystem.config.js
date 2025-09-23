module.exports = {
  apps: [
    {
      name: 'tada',
      script: 'npm',
      args: 'start -- -p 3700',
      cwd: '/var/www/meatspace.lol/tada',
      env: {
        NODE_ENV: 'production',
        PORT: 3700
      },
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      error_file: '/var/log/pm2/tada-error.log',
      out_file: '/var/log/pm2/tada-out.log',
      log_file: '/var/log/pm2/tada.log',
      time: true
    }
  ]
};