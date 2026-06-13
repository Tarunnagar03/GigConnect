import { motion } from 'framer-motion';

const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  loading = false,
  disabled = false,
  icon,
  iconPosition = 'left',
  onClick,
  type = 'button',
  className = '',
  ...props
}) => {
  const base = `
    inline-flex items-center justify-center gap-2 font-semibold
    rounded-xl border transition-all duration-200 focus:outline-none
    focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent
    disabled:opacity-50 disabled:cursor-not-allowed select-none
  `;

  const variants = {
    primary: `
      bg-gradient-to-r from-violet-600 to-violet-500
      hover:from-violet-500 hover:to-violet-400
      text-white border-transparent shadow-lg
      hover:shadow-violet-500/30 focus-visible:ring-violet-500
      active:scale-[0.98]
    `,
    secondary: `
      bg-white/5 hover:bg-white/10 text-white
      border-white/10 hover:border-white/20
      focus-visible:ring-violet-500
    `,
    outline: `
      bg-transparent text-violet-400
      border-violet-500/50 hover:border-violet-400
      hover:bg-violet-500/10 focus-visible:ring-violet-500
    `,
    ghost: `
      bg-transparent hover:bg-white/5
      text-slate-300 hover:text-white
      border-transparent focus-visible:ring-slate-500
    `,
    danger: `
      bg-gradient-to-r from-red-600 to-red-500
      hover:from-red-500 hover:to-red-400
      text-white border-transparent shadow-lg
      hover:shadow-red-500/30 focus-visible:ring-red-500
    `,
    success: `
      bg-gradient-to-r from-emerald-600 to-emerald-500
      hover:from-emerald-500 hover:to-emerald-400
      text-white border-transparent shadow-lg
      hover:shadow-emerald-500/30 focus-visible:ring-emerald-500
    `,
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-5 py-2.5 text-sm',
    lg: 'px-6 py-3 text-base',
    xl: 'px-8 py-4 text-lg',
  };

  return (
    <motion.button
      whileTap={{ scale: disabled || loading ? 1 : 0.97 }}
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={`${base} ${variants[variant]} ${sizes[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {loading ? (
        <>
          <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
          </svg>
          <span>Loading…</span>
        </>
      ) : (
        <>
          {icon && iconPosition === 'left' && <span>{icon}</span>}
          {children}
          {icon && iconPosition === 'right' && <span>{icon}</span>}
        </>
      )}
    </motion.button>
  );
};

export default Button;
