import { useLayoutEffect, useState } from 'react';

// Same responsive pattern as barplotapp: measure the container and let React
// render the SVG at the measured size, with a ResizeObserver for layout changes.
export function useDimensions(targetRef) {
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  useLayoutEffect(() => {
    const element = targetRef.current;
    if (!element) return undefined;

    const updateDimensions = () => {
      setDimensions({ width: element.offsetWidth, height: element.offsetHeight });
    };
    updateDimensions();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateDimensions);
      return () => window.removeEventListener('resize', updateDimensions);
    }

    const observer = new ResizeObserver(updateDimensions);
    observer.observe(element);
    return () => observer.disconnect();
  }, [targetRef]);

  return dimensions;
}
