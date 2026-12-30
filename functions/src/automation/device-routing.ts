import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export const routingError = 'לא התקבל אישור תקף מתוכנת הדיווח במחשב זה. יש לבדוק את החיבור לחווה ולקופה ולנסות שוב.';

// Installation tokens and configured agent names can be shared across PCs.
// The browser and the job only see a digest of the local device credential.
export function deviceIdFor(key: unknown): string | null {
  return typeof key === 'string' && /^[a-f0-9]{64}$/.test(key)
    ? createHash('sha256').update(key).digest('hex') : null;
}

// Let older clients complete only previously running, unbound jobs.
export function runningDeviceFilter(deviceId: string | null): [string, string, string] {
  return ['payload->>targetDeviceId', deviceId ? 'eq' : 'is', deviceId ?? 'null'];
}

function signature(secret: string, schema: string, provider: string, data: string) {
  return createHmac('sha256', secret)
    .update(JSON.stringify(['automation-route-v1', schema, provider, data]))
    .digest('hex');
}

// Issued only after authenticating the agent for this farm and provider.
// Expiry limits enqueueing, never the lifetime of a job already in the queue.
export function issueRoutingTicket(secret: string, schema: string, provider: string, deviceId: string) {
  const data = deviceId + '.' + (Date.now() + 120_000);
  return data + '.' + signature(secret, schema, provider, data);
}

export function verifyRoutingTicket(secret: string, schema: string, provider: string, ticket: unknown) {
  if (typeof ticket !== 'string' || !/^[a-f0-9]{64}\.\d{13}\.[a-f0-9]{64}$/.test(ticket)) return null;
  const [deviceId, expiry, mac] = ticket.split('.');
  const expected = signature(secret, schema, provider, deviceId + '.' + expiry);
  if (!timingSafeEqual(Buffer.from(mac), Buffer.from(expected)) || Number(expiry) <= Date.now()) return null;
  return deviceId;
}
