import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.fossilsafari.game',
  appName: 'Fossil Safari',
  webDir: 'dist',
  backgroundColor: '#2b1d12',
  android: { allowMixedContent: false },
};
export default config;
