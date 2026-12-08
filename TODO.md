# TODO

## Verify the production database certificate

The backend's connection to Aurora is encrypted but doesn't check Aurora's certificate, the same as under Prisma 6. Something between EC2 and RDS could impersonate the database.

Background: Prisma 7 connects through `node-postgres`, which reads `sslmode` differently from libpq. In production, `apps/backend/src/db.ts` adds `uselibpqcompat=true` to the connection string, plus `sslmode=require` if the URL sets no `sslmode`. Without that, every query fails with a 500. Anything the URL sets explicitly wins, so the steps below need no code change.

1. On the EC2 host, install AWS's RDS CA bundle:
   ```bash
   sudo curl -fsSo /etc/ssl/certs/rds-global-bundle.pem \
     https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem
   grep -c "BEGIN CERTIFICATE" /etc/ssl/certs/rds-global-bundle.pem   # > 0
   ```
2. Back up `/var/www/backend/shared/.env`, then add `sslmode=verify-full&sslrootcert=/etc/ssl/certs/rds-global-bundle.pem` to `DATABASE_URL`. Start with `?` if the URL has no query string, otherwise `&`. The URL must use the RDS endpoint hostname, not an IP, because `verify-full` checks the hostname.
3. `sudo systemctl restart naru-backend`, check `journalctl -u naru-backend -n 30 --no-pager`, and log in on naru.page.
4. Run `npx prisma migrate status` in `/var/www/backend/current`. The deploy's database check and migrations run through the Prisma CLI, whose engine may not accept `verify-full`. If it fails, every deploy will fail. Give the CLI and the app separate URLs before keeping the change.
5. Prove verification is on: point `sslrootcert` at the wrong bundle (e.g. `/etc/ssl/certs/ca-bundle.crt`), restart, and confirm the connection fails. Then put the right path back.

To revert: `sudo cp /var/www/backend/shared/.env.bak /var/www/backend/shared/.env && sudo systemctl restart naru-backend`

## Automatic security updates on the server, with email alerts

The EC2 host only gets OS patches when someone runs `dnf upgrade` by hand. Have `dnf-automatic` install security updates daily, and email a summary through SNS. EC2 blocks outbound port 25 by default, so the built-in email emitter won't work without a mail relay. Keep this out of the deploy pipeline: it would mix package failures with code failures, and deploys are too irregular to patch on.

### 1. Install and configure `dnf-automatic` (on the host)

1. `sudo dnf install -y dnf-automatic`
2. `sudo dnf updateinfo list security` shows what is pending.
3. Back up and edit `/etc/dnf/automatic.conf`:
   ```ini
   [commands]
   upgrade_type = security
   download_updates = yes
   apply_updates = yes

   [emitters]
   emit_via = stdio,command

   [command]
   command_format = "aws sns publish --region us-east-1 --topic-arn arn:aws:sns:us-east-1:<account-id>:naru-server-alerts --subject 'Security updates installed on naru' --message file:///dev/stdin"
   stdin_format = "{body}"
   ```
4. Optional, to change the run time: `sudo systemctl edit dnf-automatic.timer` and add `[Timer]`, then `OnCalendar=` (empty, clears the default), then `OnCalendar=*-*-* 09:00`.
5. `sudo systemctl enable --now dnf-automatic.timer`, then `systemctl list-timers 'dnf-automatic*'` to see the next run.

Amazon Linux 2023 locks the release version, so this only patches within it. Moving to a newer release stays manual (`sudo dnf check-release-update`).

### 2. Email through SNS (AWS console)

1. SNS, us-east-1: create a Standard topic `naru-server-alerts`. Add an Email subscription for whoever should get alerts, and click the confirmation link in the email.
2. IAM → Roles → `NaruServerRole` → add an inline policy `naru-sns-alerts` allowing only `sns:Publish` on that topic's ARN.
3. Test from the host:
   ```bash
   aws sns publish --region us-east-1 \
     --topic-arn arn:aws:sns:us-east-1:<account-id>:naru-server-alerts \
     --subject "Test from naru" --message "Alerts work."
   ```
4. `sudo systemctl start dnf-automatic.service`, then `journalctl -u dnf-automatic -n 30 --no-pager`. The command emitter should only fire when there are updates, so no email can just mean nothing was pending.

### 3. Restarts, which automation does not do

- Updated libraries only take effect when a service restarts. `sudo dnf needs-restarting -s` lists services still running old code; restart `nginx` or `naru-backend` if listed.
- Kernel and glibc updates need a reboot. `sudo dnf needs-restarting -r` says whether one is needed. Reboot at a quiet time.
- Before the first reboot, check that `systemctl is-enabled nginx naru-backend` says `enabled` for both. nginx was stopped by hand during the Let's Encrypt setup on 2026-12-08.
- Follow-up: a daily systemd timer that runs `dnf needs-restarting -r` and publishes to the same SNS topic when a reboot is pending.

To undo: `sudo systemctl disable --now dnf-automatic.timer`. Installed updates stay.
