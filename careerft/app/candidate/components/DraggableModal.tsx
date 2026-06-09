'use client';

import React, { useState, useEffect, useRef } from 'react';
import { X, GripHorizontal } from 'lucide-react';

interface DraggableModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  defaultPosition?: { x: number; y: number };
  width?: string;
  icon?: React.ReactNode;
}

export function DraggableModal({ 
  isOpen, 
  onClose, 
  title, 
  children, 
  defaultPosition = { x: 50, y: 50 },
  width = 'w-80',
  icon
}: DraggableModalProps) {
  const [position, setPosition] = useState(defaultPosition);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  
  const modalRef = useRef<HTMLDivElement>(null);

  // Bring to front on click
  const [zIndex, setZIndex] = useState(50);

  useEffect(() => {
    if (isOpen) {
      // Small random offset to prevent exact stacking
      const randomOffset = Math.floor(Math.random() * 20);
      setPosition({ x: defaultPosition.x + randomOffset, y: defaultPosition.y + randomOffset });
      setZIndex(Date.now()); // Highest z-index when opened
    }
  }, [isOpen, defaultPosition.x, defaultPosition.y]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        setPosition({
          x: e.clientX - dragOffset.x,
          y: e.clientY - dragOffset.y
        });
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, dragOffset]);

  const handleMouseDown = (e: React.MouseEvent) => {
    setZIndex(Date.now()); // Bring to front when clicked
    if (modalRef.current) {
      const rect = modalRef.current.getBoundingClientRect();
      setDragOffset({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      });
      setIsDragging(true);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      ref={modalRef}
      onMouseDown={() => setZIndex(Date.now())}
      style={{
        position: 'fixed',
        left: `${position.x}px`,
        top: `${position.y}px`,
        zIndex,
      }}
      className={`${width} bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col`}
    >
      {/* Header - Draggable Area */}
      <div 
        onMouseDown={handleMouseDown}
        className="bg-slate-50 border-b border-slate-100 p-3 flex items-center justify-between cursor-move select-none"
      >
        <div className="flex items-center gap-2">
          <GripHorizontal size={16} className="text-slate-400" />
          {icon && <span className="text-slate-600">{icon}</span>}
          <span className="text-xs font-bold text-slate-700 uppercase tracking-widest">{title}</span>
        </div>
        <button 
          onClick={onClose}
          className="p-1 hover:bg-slate-200 rounded-lg transition-colors text-slate-500"
        >
          <X size={16} />
        </button>
      </div>

      {/* Content */}
      <div className="p-4 flex-1 overflow-y-auto custom-scrollbar max-h-[80vh]">
        {children}
      </div>
    </div>
  );
}
