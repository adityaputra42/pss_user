import { motion } from 'framer-motion';
import type { ButtonHTMLAttributes } from 'react';

type Props = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'onAnimationStart' | 'onAnimationEnd' | 'onDrag' | 'onDragStart' | 'onDragEnd'
>;

export default function BounceButton({ className, ...props }: Props) {
  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      whileHover={{ scale: props.disabled ? 1 : 1.03 }}
      className={className}
      {...props}
    />
  );
}
