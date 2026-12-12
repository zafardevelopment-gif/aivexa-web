export function Flash({ sp }: { sp: Record<string, string | undefined> }) {
  if (sp.ok) return <p className="note ok" role="status">{sp.ok}</p>;
  if (sp.err) return <p className="note bad" role="alert">{sp.err}</p>;
  return null;
}
