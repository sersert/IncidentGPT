# Run the web UI locally

Try the sign-in page and the dashboard with Docker Compose. You only need Git, Docker and a free port on 8186.

## Start the preview <!-- start -->

```bash
git clone https://github.com/sersert/IncidentGPT.git
cd IncidentGPT
docker compose -p incidentgpt-login-preview -f deploy/login-preview.compose.yaml up -d --build
```

Compose builds the UI and backend and starts Redis. The preview listens on the loopback address. It has no connection to Alertmanager, Telegram or a model provider.

## Sign in <!-- login -->

Open [http://127.0.0.1:8186](http://127.0.0.1:8186). Use `preview-operator` and `preview-only-password`. The local preview is the only place to use this shared account.

If your browser’s preferred language is Russian, the sign-in page opens in Russian. Otherwise it opens in English. Select **RU** or **EN** in the header to save your preference.

The dashboard starts with an empty queue. Open the incident list at `/incidents` or the operator guide at `/help`.

## Check the session <!-- verify -->

With Python 3 installed, run the repository’s browser session check in the same directory.

```bash
python3 deploy/check-browser-session.py
```

Look for `PASS`. The script checks that anonymous requests are blocked, a signed-in user can load the dashboard, and signing out revokes the session.

## Stop the preview <!-- stop -->

```bash
docker compose -p incidentgpt-login-preview -f deploy/login-preview.compose.yaml down
```

The Redis volume remains available for the next run. To process a real webhook, [install the Kubernetes components](installation.md).
