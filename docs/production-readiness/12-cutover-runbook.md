# Production cutover runbook

## Before deployment

1. Take a verified database backup and record its restore point.
2. Confirm `main` has a green Production gates run.
3. Copy `deploy/production.env.example` values into the server `.env`; do not commit secrets or server environment files.
4. Remove the untracked deployment override after its port settings have been moved into `.env`.
5. Confirm Nginx uses `deploy/nobleshop.uk.nginx.conf`, then reload Nginx only after its syntax test succeeds.

## Release

1. Run `deploy/release-easy-shop.sh` from the Easy Shop checkout.
2. Confirm backend and frontend Compose health both report `healthy`.
3. Test HTTPS storefront, registration, login, onboarding, one seller save, and one public storefront read.
4. Watch structured application logs and error monitoring for 30 minutes before expanding traffic.

## Required operator work

- Replace password-based root SSH with a non-root deployment user and SSH keys. Rotate any credentials previously shared outside the server.
- Enable automated MongoDB backups, test a restore into an isolated database, and retain evidence.
- Configure uptime checks, error alerts, log retention, and an incident contact path.
- Verify production webhook signatures and provider callbacks for Meta, Stripe, delivery, email, and AI services before enabling each provider.
- Protect `main` so production gates must pass before merge or deployment.

## Rollback

Stop routing new traffic. Restore the previously known-good image/source revision only after confirming its database compatibility. Do not roll back application code across schema/data changes without a tested rollback procedure.
