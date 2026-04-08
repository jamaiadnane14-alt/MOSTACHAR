"use client";
import { motion, HTMLMotionProps } from "framer-motion";
import { fadeUp } from "../../lib/animations";

interface AnimatedCardProps extends HTMLMotionProps<"div"> {
  children: React.ReactNode;
  index?: number;
  className?: string;
  delayOverride?: number;
}

export function AnimatedCard({ children, index = 0, className = "", delayOverride, ...props }: AnimatedCardProps) {
  return (
    <motion.div
      variants={fadeUp}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-50px" }}
      custom={delayOverride !== undefined ? delayOverride : index}
      whileHover={{
        y: -4,
        boxShadow: "0 0 20px rgba(212,175,55,0.15)",
        borderColor: "rgba(212,175,55,0.3)",
        transition: { duration: 0.3 }
      }}
      className={`relative bg-gradient-to-br from-[#1a2744] to-[#0f1a2e] border border-[#243352]/60 rounded-2xl p-6 backdrop-blur-sm overflow-hidden ${className}`}
      {...props}
    >
      {/* Subtle shimmer overlay on hover */}
      <div className="absolute inset-0 opacity-0 hover:opacity-100 transition-opacity duration-500 pointer-events-none">
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[#D4AF37]/5 to-transparent animate-shimmer-slide" />
      </div>
      {children}
    </motion.div>
  );
}
