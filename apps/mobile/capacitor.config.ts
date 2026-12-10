import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.apnaspace.resident',
  appName: 'ApnaSpace',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    cleartext: true,
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      backgroundColor: '#1F4B99',
    },
    StatusBar: {
      style: 'LIGHT',
      backgroundColor: '#1F4B99',
    },
  },
};

export default config;