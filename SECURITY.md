# NanoXR Security Policy

## Security update behavior

NanoXR applications should pin a trusted Ed25519 public key and verify the detached signature on every downloaded policy. The signed payload is exact UTF-8 JSON text; do not parse and reserialize it before signature verification.

Required payload fields:
- `minSafeVersion`: lowest engine version permitted to run the full feature set.
- `expiresAt`: ISO-8601 expiration timestamp.

Optional fields:
- `latestVersion`: latest available release.
- `releaseUrl`: official release page.
- `securityMessage`: short explanation of a security floor.

An unsigned, invalid, expired, or unverifiable policy must never be treated as proof that an update is safe or that a remote party may disable the application. If a previously verified policy is available, an application may use it for a short, locally configured offline grace period. After that, enter restricted mode and explain the issue. Preserve local project data and allow diagnostics/export.

## Signing and key rotation

The project maintainer must generate an Ed25519 key pair offline, keep the private key out of GitHub Pages, npm packages, browser code and client applications, and pin the public key in the consuming application. Publish a new public key through a separately trusted application update before rotating signing keys. Never commit private keys or signing secrets.

## Threat model

- Verify policy signatures before trusting minimum-version or release metadata.
- Use HTTPS and omit credentials when fetching public policy.
- Do not execute downloaded JavaScript as an update mechanism.
- Pin production dependencies and release URLs.
- Treat browser GPU and device information as estimates, not security guarantees.
- Use Content Security Policy, safe DOM APIs and input validation in host applications.
- NanoXR's debug console must not collect passwords, form contents, access tokens or arbitrary page storage.

## Limitation

The repository does not yet publish a signed policy or a pinned production public key. Until maintainers provision those out-of-band, the Guardian can verify a policy only when the consuming application supplies its trusted key. This module does not silently claim that an unsigned policy is secure.
