# Security Policy

## Supported versions

Only the latest version on the `main` branch receives security fixes.

## Reporting a vulnerability

Please do not report security vulnerabilities in public issues.

Use GitHub's private reporting instead: open the **Security** tab of this repository, select **Report a vulnerability**, and include:

- a description of the problem and its impact
- the steps needed to reproduce it
- the affected files or endpoints

You can expect an acknowledgement within 7 days.

## Security model

LogSec is designed for a single operator running it on a trusted machine or network.

- **Ingestion** is protected by an API key sent in the `X-API-Key` header. Agents and the server must share the same key.
- **Delete actions** use the same API key. That key is part of the dashboard's JavaScript, so anyone who can open the dashboard can read it.
- **The dashboard has no login.** Anyone who can reach it can search, export and delete records.
- **Traffic is unencrypted** by default. The built-in PHP server serves plain HTTP.
- **Agents read sensitive logs** and run with elevated privileges: root on Linux, Administrator on Windows.

## Deployment recommendations

- Change the default API key (`key123`) before use. See [INSTALL.md](INSTALL.md).
- Run the server on `127.0.0.1`, or on a trusted network only. Do not expose it to the internet.
- If agents must connect over an untrusted network, place the server behind a reverse proxy that provides HTTPS and authentication.
- Protect `server/logs.db`. It stores usernames, IP addresses and raw log messages, and it should never be committed to a repository or shared.
- Run each agent with the lowest privileges that still let it read the logs it needs.
