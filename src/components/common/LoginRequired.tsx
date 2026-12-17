import { Link } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface LoginRequiredProps {
  icon: LucideIcon;
  title: string;
  description: string;
}

const LoginRequired: React.FC<LoginRequiredProps> = ({
  icon: Icon,
  title,
  description,
}) => (
  <div className="mx-auto max-w-md px-5 py-20 text-center">
    <span className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-white">
      <Icon className="h-6 w-6" />
    </span>

    <h1 className="font-display text-xl font-bold">{title}</h1>
    <p className="mb-6 mt-2 text-sm text-muted">{description}</p>

    <div className="flex flex-col justify-center gap-3 sm:flex-row">
      <Link to="/login" className="btn-primary px-6 py-3 text-sm">
        <LogIn className="h-4 w-4" /> Log in
      </Link>
      <Link to="/" className="btn-secondary px-6 py-3 text-sm">
        Back to home
      </Link>
    </div>
  </div>
);

export default LoginRequired;
