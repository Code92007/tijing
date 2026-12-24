#!/usr/bin/env bash
set -euo pipefail

repo_dir="${1:-/root/tijing}"
web_root="${2:-/root/tijing/public}"

install -d -m 0755 "$web_root"
install -m 0644 "$repo_dir/index.html" "$web_root/index.html"
install -m 0644 "$repo_dir/styles.css" "$web_root/styles.css"
install -m 0644 "$repo_dir/app.js" "$web_root/app.js"
install -m 0644 "$repo_dir/oj-wall.js" "$web_root/oj-wall.js"
install -m 0644 "$repo_dir/problem-set-export.js" "$web_root/problem-set-export.js"
install -m 0644 "$repo_dir/regional-problem-sets.js" "$web_root/regional-problem-sets.js"
install -m 0644 "$repo_dir/regional-problem-sets.css" "$web_root/regional-problem-sets.css"
cp -R "$repo_dir/regionals" "$web_root/"
install -d -m 0755 "$web_root/vendor"
cp -R "$repo_dir/vendor/katex" "$web_root/vendor/"
install -m 0644 "$repo_dir/config.js" "$web_root/config.js"
install -m 0644 "$repo_dir/.nojekyll" "$web_root/.nojekyll"

install -d -m 0755 "$web_root/classics"
for file in index.html classics-base.css classics.css classics.js classics-core.js classics-data.json; do
  install -m 0644 "$repo_dir/classics/$file" "$web_root/classics/$file"
done

echo "Published tijing static files to $web_root"
