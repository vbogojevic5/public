import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Path, Circle, Rect, G, Line } from 'react-native-svg';
import { colors } from '../theme';

interface IconProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
}

// Tab Bar Icons
export const BikeIcon: React.FC<IconProps> = ({ 
  size = 24, 
  color = colors.text,
  strokeWidth = 2 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="5.5" cy="17.5" r="3.5" stroke={color} strokeWidth={strokeWidth} />
    <Circle cx="18.5" cy="17.5" r="3.5" stroke={color} strokeWidth={strokeWidth} />
    <Path 
      d="M15 6H19L17 17.5" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
    <Path 
      d="M5.5 17.5L8 11L12 11L15 6" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
    <Path 
      d="M8 11L12 17.5" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
    />
  </Svg>
);

export const MapPinIcon: React.FC<IconProps> = ({ 
  size = 24, 
  color = colors.text,
  strokeWidth = 2 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path 
      d="M12 21C12 21 19 14.5 19 9.5C19 5.36 15.87 2 12 2C8.13 2 5 5.36 5 9.5C5 14.5 12 21 12 21Z" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
    <Circle cx="12" cy="9.5" r="2.5" stroke={color} strokeWidth={strokeWidth} />
  </Svg>
);

export const HistoryIcon: React.FC<IconProps> = ({ 
  size = 24, 
  color = colors.text,
  strokeWidth = 2 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="9" stroke={color} strokeWidth={strokeWidth} />
    <Path 
      d="M12 7V12L15 14" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
  </Svg>
);

export const UserIcon: React.FC<IconProps> = ({ 
  size = 24, 
  color = colors.text,
  strokeWidth = 2 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="8" r="4" stroke={color} strokeWidth={strokeWidth} />
    <Path 
      d="M4 20C4 16.6863 7.13401 14 11 14H13C16.866 14 20 16.6863 20 20" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
    />
  </Svg>
);

// Action Icons
export const QRCodeIcon: React.FC<IconProps> = ({ 
  size = 24, 
  color = colors.text,
  strokeWidth = 2 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="3" width="7" height="7" rx="1" stroke={color} strokeWidth={strokeWidth} />
    <Rect x="14" y="3" width="7" height="7" rx="1" stroke={color} strokeWidth={strokeWidth} />
    <Rect x="3" y="14" width="7" height="7" rx="1" stroke={color} strokeWidth={strokeWidth} />
    <Rect x="14" y="14" width="3" height="3" stroke={color} strokeWidth={strokeWidth} />
    <Rect x="18" y="14" width="3" height="3" stroke={color} strokeWidth={strokeWidth} />
    <Rect x="14" y="18" width="3" height="3" stroke={color} strokeWidth={strokeWidth} />
    <Rect x="18" y="18" width="3" height="3" stroke={color} strokeWidth={strokeWidth} />
  </Svg>
);

export const ChevronRightIcon: React.FC<IconProps> = ({ 
  size = 24, 
  color = colors.text,
  strokeWidth = 2 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path 
      d="M9 6L15 12L9 18" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
  </Svg>
);

export const ChevronDownIcon: React.FC<IconProps> = ({ 
  size = 24, 
  color = colors.text,
  strokeWidth = 2 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path 
      d="M6 9L12 15L18 9" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
  </Svg>
);

export const EditIcon: React.FC<IconProps> = ({ 
  size = 24, 
  color = colors.text,
  strokeWidth = 2 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path 
      d="M11 4H4C3.46957 4 2.96086 4.21071 2.58579 4.58579C2.21071 4.96086 2 5.46957 2 6V20C2 20.5304 2.21071 21.0391 2.58579 21.4142C2.96086 21.7893 3.46957 22 4 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V13" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
    <Path 
      d="M18.5 2.50001C18.8978 2.10219 19.4374 1.87869 20 1.87869C20.5626 1.87869 21.1022 2.10219 21.5 2.50001C21.8978 2.89784 22.1213 3.4374 22.1213 4.00001C22.1213 4.56262 21.8978 5.10219 21.5 5.50001L12 15L8 16L9 12L18.5 2.50001Z" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
  </Svg>
);

export const LockIcon: React.FC<IconProps> = ({ 
  size = 24, 
  color = colors.text,
  strokeWidth = 2 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="11" width="18" height="11" rx="2" stroke={color} strokeWidth={strokeWidth} />
    <Path 
      d="M7 11V7C7 4.23858 9.23858 2 12 2C14.7614 2 17 4.23858 17 7V11" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
    />
  </Svg>
);

export const WalletIcon: React.FC<IconProps> = ({ 
  size = 24, 
  color = colors.text,
  strokeWidth = 2 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path 
      d="M21 4H3C1.89543 4 1 4.89543 1 6V18C1 19.1046 1.89543 20 3 20H21C22.1046 20 23 19.1046 23 18V6C23 4.89543 22.1046 4 21 4Z" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
    <Path 
      d="M1 10H23" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
    />
    <Circle cx="18" cy="15" r="1" fill={color} />
  </Svg>
);

export const CreditCardIcon: React.FC<IconProps> = ({ 
  size = 24, 
  color = colors.text,
  strokeWidth = 2 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="1" y="4" width="22" height="16" rx="2" stroke={color} strokeWidth={strokeWidth} />
    <Path d="M1 10H23" stroke={color} strokeWidth={strokeWidth} />
    <Path d="M5 15H10" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </Svg>
);

export const BellIcon: React.FC<IconProps> = ({ 
  size = 24, 
  color = colors.text,
  strokeWidth = 2 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path 
      d="M18 8C18 6.4087 17.3679 4.88258 16.2426 3.75736C15.1174 2.63214 13.5913 2 12 2C10.4087 2 8.88258 2.63214 7.75736 3.75736C6.63214 4.88258 6 6.4087 6 8C6 15 3 17 3 17H21C21 17 18 15 18 8Z" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
    <Path 
      d="M13.73 21C13.5542 21.3031 13.3019 21.5547 12.9982 21.7295C12.6946 21.9044 12.3504 21.9965 12 21.9965C11.6496 21.9965 11.3054 21.9044 11.0018 21.7295C10.6982 21.5547 10.4458 21.3031 10.27 21" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
  </Svg>
);

export const LogoutIcon: React.FC<IconProps> = ({ 
  size = 24, 
  color = colors.text,
  strokeWidth = 2 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path 
      d="M9 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V5C3 4.46957 3.21071 3.96086 3.58579 3.58579C3.96086 3.21071 4.46957 3 5 3H9" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
    <Path 
      d="M16 17L21 12L16 7" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
    <Path 
      d="M21 12H9" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
  </Svg>
);

export const FilterIcon: React.FC<IconProps> = ({ 
  size = 24, 
  color = colors.text,
  strokeWidth = 2 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path 
      d="M4 21V14" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
    <Path 
      d="M4 10V3" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
    <Path 
      d="M12 21V12" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
    <Path 
      d="M12 8V3" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
    <Path 
      d="M20 21V16" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
    <Path 
      d="M20 12V3" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
    <Path 
      d="M1 14H7" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
    <Path 
      d="M9 8H15" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
    <Path 
      d="M17 16H23" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
  </Svg>
);

export const XIcon: React.FC<IconProps> = ({ 
  size = 24, 
  color = colors.text,
  strokeWidth = 2 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path 
      d="M18 6L6 18" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
    <Path 
      d="M6 6L18 18" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
  </Svg>
);

export const CheckIcon: React.FC<IconProps> = ({ 
  size = 24, 
  color = colors.text,
  strokeWidth = 2 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path 
      d="M20 6L9 17L4 12" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
  </Svg>
);

export const PlusIcon: React.FC<IconProps> = ({ 
  size = 24, 
  color = colors.text,
  strokeWidth = 2 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path 
      d="M12 5V19" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
    <Path 
      d="M5 12H19" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
  </Svg>
);

export const RefreshIcon: React.FC<IconProps> = ({ 
  size = 24, 
  color = colors.text,
  strokeWidth = 2 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path 
      d="M1 4V10H7" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
    <Path 
      d="M23 20V14H17" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
    <Path 
      d="M20.49 9C19.9828 7.56678 19.1209 6.28538 17.9845 5.27542C16.8482 4.26546 15.4745 3.55976 13.9917 3.22426C12.5089 2.88875 10.9652 2.93434 9.50481 3.35677C8.04437 3.77921 6.71475 4.56471 5.64 5.64L1 10M23 14L18.36 18.36C17.2853 19.4353 15.9556 20.2208 14.4952 20.6432C13.0348 21.0657 11.4911 21.1113 10.0083 20.7757C8.52547 20.4402 7.1518 19.7345 6.01547 18.7246C4.87913 17.7146 4.01717 16.4332 3.51 15" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
  </Svg>
);

export const CalendarIcon: React.FC<IconProps> = ({ 
  size = 24, 
  color = colors.text,
  strokeWidth = 2 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="4" width="18" height="18" rx="2" stroke={color} strokeWidth={strokeWidth} />
    <Path d="M16 2V6" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Path d="M8 2V6" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Path d="M3 10H21" stroke={color} strokeWidth={strokeWidth} />
  </Svg>
);

export const PlayIcon: React.FC<IconProps> = ({ 
  size = 24, 
  color = colors.text,
  strokeWidth = 2 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path 
      d="M5 3L19 12L5 21V3Z" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
  </Svg>
);

export const PauseIcon: React.FC<IconProps> = ({ 
  size = 24, 
  color = colors.text,
  strokeWidth = 2 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="6" y="4" width="4" height="16" rx="1" stroke={color} strokeWidth={strokeWidth} />
    <Rect x="14" y="4" width="4" height="16" rx="1" stroke={color} strokeWidth={strokeWidth} />
  </Svg>
);

export const StopIcon: React.FC<IconProps> = ({ 
  size = 24, 
  color = colors.text,
  strokeWidth = 2 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="4" y="4" width="16" height="16" rx="2" stroke={color} strokeWidth={strokeWidth} />
  </Svg>
);

// Empty State Icons (larger, decorative)
export const EmptyHistoryIcon: React.FC<{ size?: number; color?: string }> = ({ 
  size = 120, 
  color = colors.primaryLight 
}) => (
  <Svg width={size} height={size} viewBox="0 0 120 120" fill="none">
    <Circle cx="60" cy="60" r="45" stroke={color} strokeWidth="2" strokeDasharray="8 4" />
    <Circle cx="60" cy="60" r="35" stroke={color} strokeWidth="2" />
    <Path 
      d="M60 35V60L75 70" 
      stroke={color} 
      strokeWidth="3" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
    <Circle cx="60" cy="60" r="3" fill={color} />
  </Svg>
);

export const EmptyBikeIcon: React.FC<{ size?: number; color?: string }> = ({ 
  size = 120, 
  color = colors.primaryLight 
}) => (
  <Svg width={size} height={size} viewBox="0 0 120 120" fill="none">
    <Circle cx="30" cy="75" r="18" stroke={color} strokeWidth="2" />
    <Circle cx="90" cy="75" r="18" stroke={color} strokeWidth="2" />
    <Path 
      d="M75 30H95L85 75" 
      stroke={color} 
      strokeWidth="3" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
    <Path 
      d="M30 75L45 50L65 50L75 30" 
      stroke={color} 
      strokeWidth="3" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
    <Path 
      d="M45 50L65 75" 
      stroke={color} 
      strokeWidth="3" 
      strokeLinecap="round" 
    />
    <Circle cx="30" cy="75" r="5" fill={color} />
    <Circle cx="90" cy="75" r="5" fill={color} />
  </Svg>
);

export const LocationIcon: React.FC<IconProps> = ({ 
  size = 24, 
  color = colors.text,
  strokeWidth = 2 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="3" stroke={color} strokeWidth={strokeWidth} />
    <Path 
      d="M12 2V4" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
    />
    <Path 
      d="M12 20V22" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
    />
    <Path 
      d="M2 12H4" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
    />
    <Path 
      d="M20 12H22" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
    />
  </Svg>
);

export const SettingsIcon: React.FC<IconProps> = ({ 
  size = 24, 
  color = colors.text,
  strokeWidth = 2 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="3" stroke={color} strokeWidth={strokeWidth} />
    <Path 
      d="M12 1V3" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
    />
    <Path 
      d="M12 21V23" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
    />
    <Path 
      d="M4.22 4.22L5.64 5.64" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
    />
    <Path 
      d="M18.36 18.36L19.78 19.78" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
    />
    <Path 
      d="M1 12H3" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
    />
    <Path 
      d="M21 12H23" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
    />
    <Path 
      d="M4.22 19.78L5.64 18.36" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
    />
    <Path 
      d="M18.36 5.64L19.78 4.22" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
    />
  </Svg>
);

export const HelpIcon: React.FC<IconProps> = ({ 
  size = 24, 
  color = colors.text,
  strokeWidth = 2 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" stroke={color} strokeWidth={strokeWidth} />
    <Path 
      d="M9.09 9C9.3251 8.33167 9.78915 7.76811 10.4 7.40913C11.0108 7.05016 11.7289 6.91894 12.4272 7.03871C13.1255 7.15849 13.7588 7.52152 14.2151 8.06353C14.6713 8.60553 14.9211 9.29152 14.92 10C14.92 12 11.92 13 11.92 13" 
      stroke={color} 
      strokeWidth={strokeWidth} 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    />
    <Circle cx="12" cy="17" r="1" fill={color} />
  </Svg>
);
