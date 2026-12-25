/** Rasmiy PNG logotip qo'yilguncha: ikki barg va nom. */
export const Leaves = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 48 40" aria-hidden="true">
    <path d="M24 38C22 26 14 22 3 21C5 33 13 38 24 38Z" fill="var(--leaf)" />
    <path d="M24 38C20 20 27 6 45 2C47 22 40 35 24 38Z" fill="currentColor" />
    <path d="M24 38C28 26 33 17 41 8" fill="none" stroke="var(--logo-vein, #fff)" strokeWidth="1.6" strokeLinecap="round" opacity=".7" />
  </svg>
);
export default function Logo() {
  return <span className="logo"><Leaves />Organic Green</span>;
}
