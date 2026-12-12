import type { AccessStatus } from '@/lib/formsaathi/entitlement';

const MAP: Record<AccessStatus, [string, string]> = {
  active: ['Active', 'ok'], trialing: ['Trial', ''], expired: ['Expired', 'warn'], suspended: ['Suspended', 'bad'],
};
export function StatusBadge({ s }: { s: AccessStatus }) {
  const [t, c] = MAP[s];
  return <span className={'badge ' + c}>{t}</span>;
}
