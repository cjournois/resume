#!/usr/bin/env bash
# letter-to-pdf.sh — Convert a cover letter (markdown) to a clean A4 PDF.
#
# Usage:
#   letter-to-pdf.sh <path-to-letter.md>
#
# Output: <same-dir>/<same-basename>.pdf
#
# Requires: Google Chrome installed at /Applications/Google Chrome.app.
# No pandoc, LaTeX, or extra Node/Python dependencies needed.

set -euo pipefail

input="${1:?Usage: $0 <path-to-letter.md>}"

if [[ ! -f "$input" ]]; then
  echo "Error: file not found: $input" >&2
  exit 1
fi

output="${input%.md}.pdf"

chrome="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
if [[ ! -x "$chrome" ]]; then
  echo "Error: Chrome not found at $chrome" >&2
  exit 1
fi

tmp_dir=$(mktemp -d)
trap 'rm -rf "$tmp_dir"' EXIT
tmp_html="$tmp_dir/letter.html"

# Convert markdown to HTML paragraphs.
# - Paragraphs are separated by blank lines (awk RS="").
# - Internal newlines (e.g. signature lines after `Cordialement,`) become <br>.
body=$(awk 'BEGIN { RS=""; ORS="\n" } { gsub(/\n/, "<br>\n"); print "<p>" $0 "</p>" }' "$input")

cat > "$tmp_html" <<HTML
<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<title>Lettre</title>
<style>
  @page { size: A4; margin: 2.5cm; }
  html, body {
    margin: 0; padding: 0;
    font-family: "Georgia", "Times New Roman", serif;
    font-size: 11.5pt;
    line-height: 1.55;
    color: #111;
  }
  p { margin: 0 0 1.1em 0; text-align: justify; hyphens: auto; }
  p:first-of-type { text-align: right; margin-bottom: 1.6em; }
</style>
</head>
<body>
$body
</body>
</html>
HTML

"$chrome" --headless=new --disable-gpu --no-pdf-header-footer \
  --print-to-pdf="$output" "file://$tmp_html" 2>/dev/null

echo "Generated: $output"
