#!/bin/sh
set -eu

HTML_DIR=/usr/share/nginx/html

SEO_FILE=/tmp/seo-inject.html
if [ -n "${VITE_SITE_URL:-}" ]; then
  envsubst '$VITE_SITE_URL' < /build/docker/seo-inject.template > "$SEO_FILE"
else
  : > "$SEO_FILE"
fi

INDEX="${HTML_DIR}/index.html"
if [ -f "$INDEX" ] && grep -q "<!-- RT_SEO_INJECT -->" "$INDEX"; then
  awk -v f="$SEO_FILE" '
    /<!-- RT_SEO_INJECT -->/ {
      while ((getline line < f) > 0) print line
      close(f)
      next
    }
    { print }
  ' "$INDEX" > "${INDEX}.new" && mv "${INDEX}.new" "$INDEX"
fi

exec "$@"
