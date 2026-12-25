import type { Kind } from '../lib/api';

/** 48x48 belgilar. Bir xil chiziq qalinligi, rang ota elementdan. */
const PATHS: Record<Kind, React.ReactNode> = {
  discount: <><path d="M7 26V9a2 2 0 0 1 2-2h17a4 4 0 0 1 2.800 1.200L41 20.400a4 4 0 0 1 0 5.700L26.100 41a4 4 0 0 1-5.700 0L8.200 28.800A4 4 0 0 1 7 26Z" /><circle cx="16.500" cy="16.500" r="2.500" /><path d="m21 31 8-10" /></>,
  voucher: <><path d="M5 14h38v7a4 4 0 0 0 0 7v7H5v-7a4 4 0 0 0 0-7Z" /><path d="M30 14v4m0 5v3m0 5v4M12 21h11m-11 7h7" /></>,
  radiator: <><path d="M8 11h5v25H8zM17 11h5v25h-5zM26 11h5v25h-5zM35 11h5v25h-5z" /><path d="M13 16h4m5 0h4m5 0h4M13 31h4m5 0h4m5 0h4M10 36v4m28-4v4" /></>,
  consult: <><path d="M6 10h27v18H18l-7 6v-6H6Z" /><path d="M38 17h5v17h-4v5l-6-5H21" /><path d="M13 17h13m-13 5h8" /></>,
  tea: <><path d="M8 20h26v8a12 12 0 0 1-12 12h-2A12 12 0 0 1 8 28Z" /><path d="M34 23h3a4 4 0 0 1 0 9h-4" /><path d="M21 15c-4-4 0-9 6-10 1 6-1 10-6 10Zm0 0v5" /></>,
  other: <><path d="M8 20h32v20H8zM5 13h38v7H5zM24 13v27" /><path d="M24 13c-9 0-11-8-6-8 4 0 6 8 6 8Zm0 0c9 0 11-8 6-8-4 0-6 8-6 8Z" /></>,
};
export default function PrizeIcon({ kind, ...rest }: { kind: Kind } & React.SVGProps<SVGSVGElement>) {
  return <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.600" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true" {...rest}>{PATHS[kind]}</svg>;
}
