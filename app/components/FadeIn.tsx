"use client";
import { motion, AnimatePresence } from "framer-motion";
import React from "react";

export default function FadeIn({ children, animationKey }: { children: React.ReactNode; animationKey: string }) {
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={animationKey}
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -15 }}
        transition={{ duration: 0.3, ease: "easeInOut" }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
