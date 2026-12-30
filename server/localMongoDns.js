// Development fallback for networks that refuse DNS SRV queries.
// Only the Atlas hostname is sent to the DNS resolver.
async function resolveAtlasUri(uri) {
  const parsed = new URL(uri);
  if (parsed.protocol !== 'mongodb+srv:' || !parsed.hostname.endsWith('.mongodb.net')) throw new Error('Unsupported MongoDB URI');
  const query = async (name, type) => {
    const url = new URL('https://dns.google/resolve');
    url.searchParams.set('name', name);
    url.searchParams.set('type', type);
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error('DNS HTTPS lookup failed');
    const result = await response.json();
    if (result.Status !== 0 && result.Status !== 3) throw new Error('DNS lookup failed');
    return result.Answer || [];
  };
  const [srv, txt] = await Promise.all([
    query(`_mongodb._tcp.${parsed.hostname}`, 'SRV'), query(parsed.hostname, 'TXT'),
  ]);
  const hosts = srv.filter(record => record.type === 33).map(record => {
    const parts = record.data.trim().split(/\s+/);
    const host = parts[3]?.replace(/\.$/, '');
    if (!host || !host.endsWith('.mongodb.net') || !/^\d+$/.test(parts[2])) throw new Error('Invalid Atlas SRV record');
    return `${host}:${parts[2]}`;
  });
  if (!hosts.length) throw new Error('No Atlas SRV records found');
  const options = new URLSearchParams(parsed.search);
  const txtData = txt.filter(record => record.type === 16).map(record => record.data.replace(/"\s*"/g, '').replace(/^"|"$/g, ''));
  if (txtData.length > 1) throw new Error('Unexpected Atlas TXT records');
  for (const [key, value] of new URLSearchParams(txtData[0] || '')) {
    if (!['authSource', 'replicaSet', 'loadBalanced'].includes(key)) throw new Error('Unexpected Atlas connection option');
    if (!options.has(key)) options.set(key, value);
  }
  if (!options.has('tls') && !options.has('ssl')) options.set('tls', 'true');
  const credentials = parsed.username ? `${parsed.username}${parsed.password ? `:${parsed.password}` : ''}@` : '';
  return `mongodb://${credentials}${hosts.join(',')}${parsed.pathname || '/'}?${options}`;
}

module.exports = { resolveAtlasUri };
