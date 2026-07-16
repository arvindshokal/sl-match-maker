import { motion } from 'framer-motion';

const letterVariants = {
  hidden: { rotateX: 0 },
  visible: (i) => ({
    rotateX: [0, -90, 0],
    transition: {
      duration: 0.35,
      delay: i * 0.03,
      ease: 'easeInOut',
    },
  }),
};

export default function SplitFlapText({ text, className = '' }) {
  return (
    <span
      className={`inline-flex font-data tracking-wide ${className}`}
      aria-label={text}
    >
      {text.split('').map((char, i) => (
        <motion.span
          key={`${char}-${i}`}
          custom={i}
          initial="hidden"
          animate="visible"
          variants={letterVariants}
          style={{ display: 'inline-block', transformOrigin: 'center' }}
          aria-hidden="true"
        >
          {char === ' ' ? '\u00A0' : char}
        </motion.span>
      ))}
    </span>
  );
}
