function requireEnv(name) {
  const value = process.env[name];
  if (value === undefined || value === null || String(value).trim() === '') {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function getNumberEnv(name, defaultValue) {
  const raw = process.env[name];
  if (raw === undefined || raw === null || String(raw).trim() === '') return defaultValue;
  const parsed = Number(raw);
  if (Number.isNaN(parsed)) throw new Error(`Invalid number for env var ${name}: ${raw}`);
  return parsed;
}

module.exports = { requireEnv, getNumberEnv };

