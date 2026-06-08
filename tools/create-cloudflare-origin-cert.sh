#!/usr/bin/env bash
set -euo pipefail

OUT_DIR="output/cloudflare-origin-cert"
mkdir -p "$OUT_DIR"
chmod 700 "$OUT_DIR"

KEY_FILE="$OUT_DIR/nico-wellness-origin-private-key.pem"
CSR_FILE="$OUT_DIR/nico-wellness-origin.csr"
OPENSSL_CONFIG="$OUT_DIR/openssl-origin.cnf"
PAYLOAD_FILE="$OUT_DIR/request.json"
RESPONSE_FILE="$OUT_DIR/response.json"

printf "Cloudflare API Token: "
stty -echo
read -r CF_API_TOKEN
stty echo
printf "\n"

if [ -z "$CF_API_TOKEN" ]; then
  echo "ERROR: API token is empty." >&2
  exit 1
fi

cat > "$OPENSSL_CONFIG" <<'EOF'
[ req ]
default_bits = 2048
prompt = no
default_md = sha256
distinguished_name = dn
req_extensions = req_ext

[ dn ]
CN = nico-wellness.com

[ req_ext ]
subjectAltName = @alt_names

[ alt_names ]
DNS.1 = nico-wellness.com
EOF

openssl req \
  -new \
  -newkey rsa:2048 \
  -nodes \
  -keyout "$KEY_FILE" \
  -out "$CSR_FILE" \
  -config "$OPENSSL_CONFIG" \
  >/dev/null 2>&1

chmod 600 "$KEY_FILE"

/Users/asa/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node <<'NODE'
const fs = require('fs');
const csr = fs.readFileSync('output/cloudflare-origin-cert/nico-wellness-origin.csr', 'utf8');
const payload = {
  hostnames: ['nico-wellness.com'],
  requested_validity: 5475,
  request_type: 'origin-rsa',
  csr,
};
fs.writeFileSync('output/cloudflare-origin-cert/request.json', JSON.stringify(payload));
NODE

curl -sS \
  -X POST "https://api.cloudflare.com/client/v4/certificates" \
  -H "Authorization: Bearer ${CF_API_TOKEN}" \
  -H "Content-Type: application/json" \
  --data "@$PAYLOAD_FILE" \
  > "$RESPONSE_FILE"

/Users/asa/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node <<'NODE'
const fs = require('fs');
const path = 'output/cloudflare-origin-cert/response.json';
const data = JSON.parse(fs.readFileSync(path, 'utf8'));

if (!data.success) {
  console.error('Cloudflare API error:');
  console.error(JSON.stringify(data.errors || data, null, 2));
  process.exit(1);
}

const result = data.result || {};
if (!result.certificate || !result.private_key) {
  console.error('Cloudflare API response did not include certificate/private_key.');
  console.error(JSON.stringify(data, null, 2));
  process.exit(1);
}

fs.writeFileSync('output/cloudflare-origin-cert/nico-wellness-origin-certificate.pem', result.certificate);

console.log('OK: Origin certificate created.');
console.log('Certificate: output/cloudflare-origin-cert/nico-wellness-origin-certificate.pem');
console.log('Private key:  output/cloudflare-origin-cert/nico-wellness-origin-private-key.pem');
NODE
