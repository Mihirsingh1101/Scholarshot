import 'dotenv/config';

const url = process.env.SUPABASE_FUNCTION_URL;
const key = process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const doi = process.argv.find((x) => x.startsWith('--doi='))?.split('=').slice(1).join('=') || '10.1038/s41586-019-1666-5';

if (!url) {
  console.error('Missing SUPABASE_FUNCTION_URL in environment.');
  process.exit(1);
}
if (!key) {
  console.error('Missing SUPABASE_ANON_KEY or SUPABASE_SERVICE_ROLE_KEY in environment.');
  process.exit(1);
}

async function main() {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
      apikey: key,
    },
    body: JSON.stringify({ doi }),
  });

  const text = await response.text();
  let payload = text;
  try {
    payload = JSON.parse(text);
  } catch {
    // keep text response
  }

  console.log('Status:', response.status);
  console.log('Response:', JSON.stringify(payload, null, 2));

  if (!response.ok) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
