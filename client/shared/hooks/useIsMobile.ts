'use client';

import { useEffect, useState } from 'react';

const MOBILE_BREAKPOINT_PX = 768;
const SMALL_MOBILE_BREAKPOINT_PX = 480;

interface UseIsMobileResult {
  isMobile: boolean;
  isSmallMobile: boolean;
}

export function useIsMobile(): UseIsMobileResult {
  const [isMobile, setIsMobile] = useState(false);
  const [isSmallMobile, setIsSmallMobile] = useState(false);

  useEffect(() => {
    function update() {
      const width = window.innerWidth;
      setIsSmallMobile(width < SMALL_MOBILE_BREAKPOINT_PX);
      setIsMobile(width < MOBILE_BREAKPOINT_PX);
    }

    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  return { isMobile, isSmallMobile };
}
