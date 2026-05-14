import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';

export function Toast({ message, isVisible, onClose }: { message: string; isVisible: boolean; onClose: () => void }) {
  useEffect(() => {
    if (isVisible) {
      const timer = setTimeout(() => {
        onClose();
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [isVisible, onClose]);

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: 50, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.9 }}
          className="fixed bottom-6 right-6 z-[100] bg-surface-active border border-primary text-white px-6 py-4 rounded-lg shadow-2xl flex items-center gap-3"
        >
          <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
          <span className="font-medium text-[14px]">{message}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
