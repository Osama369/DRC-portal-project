Deploying the DRC-portal-project to an EC2 Ubuntu instance (step-by-step)

This guide assumes you have:
- An EC2 instance (Ubuntu 20.04/22.04 recommended) with a public IP
- A domain name pointed (A record) to the EC2 public IP (required for Let's Encrypt)
# Deploying the DRC-portal-project to an EC2 Ubuntu instance (simple)

This guide shows a minimal deploy method that copies the production `dist/` output directly to `/var/www/drc` on the EC2 instance. No symlinks or release directories are required.

Prerequisites
- EC2 instance (Ubuntu 20.04 / 22.04 recommended) with a public IP
- A DNS A record for your domain pointing to the EC2 public IP (required for Let's Encrypt)
- SSH access (key pair) to the EC2 instance

Overview
- Build the Vite app locally (or on the server)
- Copy the `dist/` folder to the EC2 instance and sync it to `/var/www/drc`
- Install and configure Nginx on the EC2 instance using `deploy/nginx/drc` (root: `/var/www/drc`)
- Enable HTTPS with Certbot (Let's Encrypt)

---

1) Build the production artifacts (local machine / CI)

# from project root on your dev machine
npm ci
# set any VITE_ env vars (if needed) then build
npm run build
# `dist/` will be created with production files

---

2) Prepare the EC2 instance (one-time)

# SSH into your EC2 instance (PowerShell / CMD example)
ssh -i C:\path\to\your\key.pem ubuntu@ec2-X-X-X-X.compute-1.amazonaws.com

# Update and install packages
sudo apt update && sudo apt upgrade -y
sudo apt install nginx git curl -y

# Install certbot (for Let's Encrypt)
sudo apt install certbot python3-certbot-nginx -y

# Create deployment directory
sudo mkdir -p /var/www/drc
sudo chown -R ubuntu:ubuntu /var/www/drc

# Make sure EC2 Security Group allows inbound 80 and 443

---

3) Copy the build to the server (from your dev machine)

# Option A: scp (PowerShell)
scp -i C:\path\to\key.pem -r .\dist\ ubuntu@ec2-x-x-x-x.compute-1.amazonaws.com:/home/ubuntu/dist-tmp

# Option B: rsync (recommended, use WSL on Windows or run from Linux/Mac)
rsync -avz --delete ./dist/ -e "ssh -i C:\path\to\key.pem" ubuntu@ec2-x-x-x-x.compute-1.amazonaws.com:/home/ubuntu/dist-tmp/

---

4) Copy build into the web root (on EC2)

# on EC2 — simple deploy: copy files into `/var/www/drc`
sudo rsync -av --delete /home/ubuntu/dist-tmp/ /var/www/drc/
# ensure ownership
sudo chown -R www-data:www-data /var/www/drc

# Optional: if you want a quick backup before overwriting, create a tarball of the current folder:
# sudo tar -czf /var/www/drc-backup-$(date +%Y%m%d%H%M%S).tar.gz -C /var/www dcr

---

5) Install Nginx server block (copy file we added)

# Copy the nginx config from the repo to the server
sudo cp /home/ubuntu/DRC-portal-project/deploy/nginx/drc /etc/nginx/sites-available/drc
# Edit `server_name` in the config (ensure `root /var/www/drc;` is present)
sudo nano /etc/nginx/sites-available/drc

# Enable site and test
sudo ln -s /etc/nginx/sites-available/drc /etc/nginx/sites-enabled/drc
sudo nginx -t
sudo systemctl reload nginx

---

6) Obtain SSL certificate with Certbot (requires domain DNS A record)

sudo certbot --nginx -d your.domain.example
# follow prompts to automatically update your nginx conf and enable HTTPS

# Verify renewal timer
sudo systemctl status certbot.timer
# Test renewal
sudo certbot renew --dry-run

---

7) Post-deploy checks
- Visit https://your.domain.example and verify the SPA loads and client routes work (try /retailer/transactions)
- Check nginx logs for errors:
  sudo tail -F /var/log/nginx/error.log /var/log/nginx/access.log

---

8) Rollback (simple)
- If you created a backup tar before deploying, extract it to restore:
  sudo tar -xzf /var/www/drc-backup-20250929120000.tar.gz -C /var/www/drc --strip-components=1
- Or re-copy an older build from your machine or CI to `/var/www/drc` using the same rsync/scp commands above.
- After restoring files, reload nginx:
  sudo systemctl reload nginx

---

9) Optional: Build on the server instead of copying
# Install Node (nvm recommended) and build on EC2
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs
# then git clone repo, npm ci, npm run build and copy files into /var/www/drc

---

10) Notes & troubleshooting
- If you see 404 on nested routes, ensure `try_files $uri $uri/ /index.html;` is present in your nginx config (the provided file includes it).
- If Certbot fails (port 80 blocked), verify EC2 Security Group allows 80/443.
- For backend API proxying, update the `location /api/` block in the nginx config to point to your backend.

---

If you want, I can:
- Add a simple GitHub Actions workflow that builds and deploys to your EC2 instance (requires adding your SSH key as a secret), OR
- Create a PowerShell script you can run locally to perform the scp/rsync + remote deployment steps automatically. Tell me which you'd prefer and I will add it to `deploy/`.
