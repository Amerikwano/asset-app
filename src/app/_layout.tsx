import { Slot } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SplashOverlay } from '../components/Splash';
import { StoreProvider, useStore } from '../store';

function Loading() {
  const { ready } = useStore();
  return <SplashOverlay ready={ready} />;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style="auto" />
        <Slot />
        <Loading />
      </StoreProvider>
    </SafeAreaProvider>
  );
}
