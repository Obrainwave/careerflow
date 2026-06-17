'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { getImageUrl } from '@/lib/util';

const HERO_IMAGES = [
  {
    src: '/images/hero_woman0.png',
    alt: 'Professional woman using laptop in blue blazer',
    className: 'object-contain -scale-x-100',
  },
  {
    src: '/images/hero_man1.png',
    alt: 'Professional young man smiling and holding a laptop',
    className: 'object-contain',
  },
  {
    src: '/images/hero_lady.png',
    alt: 'Smiling young man traveling carrying a backpack',
    className: 'object-contain',
  },
  {
    src: '/images/hero_guy.png',
    alt: 'Professional young woman smiling and holding tablet',
    className: 'object-contain -scale-x-100',
  },
];

export default function HeroSlideshowClient() {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentImageIndex((prev) => (prev + 1) % HERO_IMAGES.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="hidden md:block relative w-[360px] sm:w-[520px] lg:w-[530px] aspect-[4/5] sm:aspect-[4.5/5] flex justify-center items-center transform transition-transform hover:scale-[1.03] duration-500 z-10 drop-shadow-2xl">
      {HERO_IMAGES.map((img, index) => (
        <div
          key={img.src}
          className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${index === currentImageIndex ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
            }`}
        >
          <Image
            src={getImageUrl(img.src)}
            alt={img.alt}
            priority={index === 0}
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className={`${img.className} -ml-7 -mt-5`}
          />
        </div>
      ))}
    </div>
  );
}
