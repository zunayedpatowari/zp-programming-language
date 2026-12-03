import React from 'react';
import zpLogoAsset from '../assets/zp-logo.png';

interface ZpLogoProps {
  size?: number;
  className?: string;
  alt?: string;
}

export const ZpLogo: React.FC<ZpLogoProps> = ({
  size = 32,
  className = '',
  alt = 'ZP official logo',
}) => {
  return (
    <img
      src={zpLogoAsset}
      width={size}
      height={size}
      alt={alt}
      draggable={false}
      style={{width: size, height: size}}
      className={`object-contain select-none shrink-0 ${className}`}
    />
  );
};
