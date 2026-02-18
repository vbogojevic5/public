import { createNavigationContainerRef } from '@react-navigation/native';

export const navigationRef = createNavigationContainerRef();

export function navigateToProfileWithNotifications() {
  if (navigationRef.isReady()) {
    navigationRef.navigate('Main' as never, { screen: 'Profile', params: { openNotifications: true } } as never);
  }
}
