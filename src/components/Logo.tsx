import logo from '../assets/logo.webp';

export const LogoMark = ({ className }: { className?: string }) => <img className={className} src={logo} width="288" height="288" alt="" />;
export default function Logo() {
  return <span className="logo"><LogoMark />Organic Green</span>;
}
