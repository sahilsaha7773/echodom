# Security

## Reporting a vulnerability

Please **do not** open a public GitHub issue for an undisclosed security vulnerability.

Preferred: use GitHub **Security advisories** for this repository (tab **Security**, then **Report a vulnerability**). That keeps details private until a fix is ready.

If advisories are not available, contact the repository maintainers through a private channel they publish on the repository or organization profile.

Include enough detail to reproduce or understand the impact (versions, affected components, minimal repro if possible).

## Handling secrets

- Never commit `.env` files, API keys, database URLs with passwords, or other credentials.
- Use each app’s `.env.example` as a template only.
- If secrets were ever committed, treat them as compromised: **rotate** credentials and remove sensitive data from history if needed.

## Supported versions

Security fixes are applied to the default branch (`main`) unless otherwise noted. Tag or release policy may evolve as the project matures.

## Code of conduct (private reports)

For [Code of Conduct](CODE_OF_CONDUCT.md) concerns that are **not** security vulnerabilities, prefer starting a **private** conversation with maintainers (for example via GitHub Discussions with contact details, if enabled). If only a private channel exists, use the same private channel you would use for security reports, and clearly state it is a conduct report, not a product vulnerability.
