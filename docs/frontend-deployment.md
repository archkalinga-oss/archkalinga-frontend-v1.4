# Frontend deployment

Frontend: https://www.archkalinga.com. The root domain redirects to www.
The build embeds `NEXT_PUBLIC_API_BASE_URL=https://api.archkalinga.com`.
This deployment does not provision or deploy the backend or its DNS record.

## Architecture

GitHub Actions checks main pushes, builds a Node 22 standalone Next.js image,
smoke-tests `/login`, transfers the commit-tagged image over SSH and runs
`ops/release.sh`. Pull requests run checks and image smoke tests without deployment.
Deployment uses the GitHub production environment secrets `DEPLOY_HOST`,
`DEPLOY_KNOWN_HOSTS` and `DEPLOY_SSH_KEY`. The dedicated key is restricted against
SSH forwarding and interactive terminals. Its deploy account has Docker access,
which is root-equivalent; repository write access must remain trusted.

The Compose project lives at `/opt/archkalinga-frontend` on `2.29.149.114`.
The web container publishes only `127.0.0.1:3014`, with a 512 MiB memory limit,
0.75 CPU quota and bounded logs. Host Nginx binds the public IP on 80/443,
preserving the todo app's localhost port 8080 and Tailscale Serve listener.
No application secrets belong in `NEXT_PUBLIC_*` values.

## Host setup

Create `/opt/archkalinga-frontend/ops` owned by deploy. Disable the unused default
Nginx site, install `ops/nginx.conf`, enable that site and validate with `nginx -t`.
Allow TCP 80/443 in UFW, then enable Nginx. DNS must have an A record at `@` pointing
to the VPS and `www` as a CNAME to `archkalinga.com`.

Create `/var/www/letsencrypt` and issue a webroot certificate for
`www.archkalinga.com` and `archkalinga.com` with Certbot. Install
`ops/nginx-tls.conf` as the site's configuration, validate and reload Nginx.
Configure a Certbot renewal deploy hook to reload Nginx, enable `certbot.timer`
and verify renewal with `certbot renew --dry-run`.

## Operations

Push to main to deploy, or run the workflow manually on main. Confirm the check
and deploy jobs both pass. The release script waits for container health and
restores the previous image if startup fails. It records the prior successful
image in `.previous-image`.

On the VPS, inspect with `docker compose ps`, `docker compose logs --tail 100 web`
and `docker stats --no-stream` from the deployment directory. For rollback run
`bash ops/release.sh "$(cat .previous-image)"`. Rollback requires a previous image;
the first deployment has none. Keep the current and previous images; remove older
frontend images deliberately as disk usage grows. Do not prune todo images.

This frontend has no database or durable user data. Preserve the host proxy
configuration and CI credentials securely. Authentication and application flows
require a separately operational API; a passing frontend health check proves only
that Next.js serves pages. Rebuild to change the public API URL.
