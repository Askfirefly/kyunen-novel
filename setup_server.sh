#!/bin/bash
set -e
echo "=== 1. Install Node.js 20 ==="
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs git nginx
echo "=== 2. Clone project ==="
cd /opt
git clone https://github.com/Askfirefly/kyunen-novel.git
cd kyunen-novel
echo "=== 3. Configure env ==="
cat > .env.local << 'ENVEOF'
NEXT_PUBLIC_SUPABASE_URL=https://uudfrhqilaomjtfmpsvn.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_H_if8CDyqB7dy4EZAWicGw_w7s3oE3G
ADMIN_PASSWORD=yuanshang1314
ENVEOF
echo "=== 4. Build ==="
npm install
npm run build
echo "=== 5. Configure Nginx ==="
cat > /etc/nginx/sites-available/kyunen << 'NGXEOF'
server {
    listen 80;
    server_name _;
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_cache_bypass $http_upgrade;
    }
}
NGXEOF
ln -sf /etc/nginx/sites-available/kyunen /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl restart nginx
echo "=== 6. Start with PM2 ==="
npm install -g pm2
pm2 start npm --name "kyunen" -- start
pm2 save
pm2 startup systemd -u root --hp /root
echo "=== 7. Open firewall ==="
ufw allow 80/tcp 2>/dev/null || true
ufw allow 443/tcp 2>/dev/null || true
echo "=== DONE ==="
echo "Server running at http://$(curl -s ifconfig.me)"
