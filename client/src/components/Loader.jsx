import { motion } from 'framer-motion';

export function Spinner({ className = '' }) {
  return (
    <motion.div
      className={`h-4 w-4 rounded-full border-2 border-current border-t-transparent ${className}`}
      animate={{ rotate: 360 }}
      transition={{ repeat: Infinity, duration: 0.7, ease: 'linear' }}
      aria-label="Loading"
      role="status"
    />
  );
}

export function GeneratingTeamsLoader() {
  const placeholderRows = Array.from({ length: 5 });

  return (
    <div
      className="flex flex-col items-center justify-center gap-4 py-12"
      role="status"
      aria-live="polite"
    >
      <Spinner className="h-8 w-8 text-primary" />
      <p className="font-display text-sm uppercase tracking-wide text-text">
        Balancing teams…
      </p>
      <div className="flex w-full max-w-xs flex-col gap-2">
        {placeholderRows.map((_, i) => (
          <motion.div
            key={i}
            className="h-3 rounded-full bg-border"
            animate={{ opacity: [0.4, 0.9, 0.4] }}
            transition={{ repeat: Infinity, duration: 1.1, delay: i * 0.1 }}
          />
        ))}
      </div>
    </div>
  );
}
