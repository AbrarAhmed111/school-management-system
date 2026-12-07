/**
 * Deterministic QR-style matrix for ID cards and receipts in mock mode.
 * With Supabase connected this renders the signed verification token from the server
 * (a real QR encoder is swapped in there); the visual footprint stays the same.
 */
export function QrMark({ value, size = 72, className }: { value: string; size?: number; className?: string }) {
  const n = 25;
  let h = 2166136261;
  const bits: boolean[] = [];
  for (let i = 0; i < n * n; i++) {
    h ^= value.charCodeAt(i % value.length) + i;
    h = Math.imul(h, 16777619);
    bits.push(((h >>> 13) & 1) === 1);
  }
  const finder = (x: number, y: number) => {
    for (const [fx, fy] of [[0, 0], [n - 7, 0], [0, n - 7]]) {
      const dx = x - fx, dy = y - fy;
      if (dx >= 0 && dx < 7 && dy >= 0 && dy < 7) return dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4) ? 1 : 0;
      if (dx >= -1 && dx <= 7 && dy >= -1 && dy <= 7) return 0;
    }
    return -1;
  };
  const cells: string[] = [];
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const f = finder(x, y);
      if (f === 1 || (f === -1 && bits[y * n + x])) cells.push(`M${x} ${y}h1v1h-1z`);
    }
  return (
    <svg viewBox={`-1 -1 ${n + 2} ${n + 2}`} width={size} height={size} className={className} shapeRendering="crispEdges" aria-label="Verification code">
      <rect x="-1" y="-1" width={n + 2} height={n + 2} fill="#fff" />
      <path d={cells.join("")} fill="#0E1424" />
    </svg>
  );
}
