import { Link } from 'react-router-dom';

/** Uygulamanın ve giriş ekranının altındaki "Aydınlatma Metni" bağlantısı */
export const KvkkFooterLink = ({ className = '' }: { className?: string }) => (
  <p className={`text-center text-xs text-muted-foreground ${className}`}>
    <Link to="/kvkk" className="underline hover:text-foreground">Aydınlatma Metni</Link>
  </p>
);
