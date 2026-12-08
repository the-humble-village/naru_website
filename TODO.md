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
