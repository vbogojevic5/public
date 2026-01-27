import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

// Storage utility that works on both web and native
// Web uses localStorage, native uses SecureStore

const isWeb = Platform.OS === 'web';
console.log('[Storage] Module loaded, platform:', Platform.OS, 'isWeb:', isWeb);

export const setItem = async (key: string, value: string): Promise<void> => {
  console.log('[Storage] setItem called:', key);
  if (isWeb) {
    try {
      localStorage.setItem(key, value);
      console.log('[Storage] setItem web success');
    } catch (e) {
      console.warn('[Storage] localStorage not available');
    }
  } else {
    console.log('[Storage] setItem native - calling SecureStore...');
    await SecureStore.setItemAsync(key, value);
    console.log('[Storage] setItem native success');
  }
};

export const getItem = async (key: string): Promise<string | null> => {
  console.log('[Storage] getItem called:', key);
  if (isWeb) {
    try {
      const value = localStorage.getItem(key);
      console.log('[Storage] getItem web result:', value ? 'found' : 'not found');
      return value;
    } catch (e) {
      console.warn('[Storage] localStorage not available');
      return null;
    }
  } else {
    console.log('[Storage] getItem native - calling SecureStore...');
    const value = await SecureStore.getItemAsync(key);
    console.log('[Storage] getItem native result:', value ? 'found' : 'not found');
    return value;
  }
};

export const deleteItem = async (key: string): Promise<void> => {
  console.log('[Storage] deleteItem called:', key);
  if (isWeb) {
    try {
      localStorage.removeItem(key);
      console.log('[Storage] deleteItem web success');
    } catch (e) {
      console.warn('[Storage] localStorage not available');
    }
  } else {
    console.log('[Storage] deleteItem native - calling SecureStore...');
    await SecureStore.deleteItemAsync(key);
    console.log('[Storage] deleteItem native success');
  }
};
