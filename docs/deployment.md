# Deployment

Target: Cloudflare Free, Workers Static Assets, apex rosebakery.co. Build command npm run build; output dist. Use Cloudflare Git integration after CI is verified. Preserve MX, TXT, DKIM and unrelated records. Existing apex web records require cutover verification. Production launch requires removal of noindex controls only after content approval. No paid resources.
