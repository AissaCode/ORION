import React from 'react';
import Svg, { Circle, Line, Defs, LinearGradient, Stop } from 'react-native-svg';

interface Props {
  size?: number;
  colorA?: string;
  colorB?: string;
}

/**
 * Distinctive minimal ORION constellation mark (three-star belt + orbital ring).
 */
export const OrionLogo: React.FC<Props> = ({ size = 28, colorA = '#4BE3FF', colorB = '#9D7BFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
    <Defs>
      <LinearGradient id="orionGrad" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
        <Stop offset="0" stopColor={colorA} />
        <Stop offset="1" stopColor={colorB} />
      </LinearGradient>
    </Defs>
    <Circle cx="16" cy="16" r="13.5" stroke="url(#orionGrad)" strokeWidth="1.4" opacity="0.85" />
    <Line x1="10" y1="20" x2="22" y2="12" stroke="url(#orionGrad)" strokeWidth="1.2" opacity="0.7" />
    <Circle cx="10.5" cy="19.5" r="2.2" fill={colorA} />
    <Circle cx="16" cy="16" r="2.6" fill="#FFFFFF" />
    <Circle cx="21.5" cy="12.5" r="2.2" fill={colorB} />
  </Svg>
);
