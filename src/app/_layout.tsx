import { Slot } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SplashOverlay } from '../components/Splash';
import { StoreProvider, useStore } from '../store';
import { ThemeProvider } from '../ThemeProvider';
import { useTheme } from '../theme';

function Bar() {
  const t = useTheme();
  return <StatusBar style={t.dark ? 'light' : 'dark'} />;
}

function Loading() {
  const { ready } = useStore();
  return <SplashOverlay ready={ready} />;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <StoreProvider>
          <Bar />
          <Slot />
          <Loading />
        </StoreProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
