import { useCallback, useEffect, useRef, useState } from 'react';
import { Stack, router, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { tokenManager } from '../services/api';
import { socketService } from '../services/socket';
import { COLORS } from '../config/api';
import {
  MeshManager,
  setMeshManager,
  NetworkMonitor,
  BackgroundMeshService,
} from '../modules/offlineMesh';

function useAuth() {
  const [state, setState] = useState<{
    isAuthenticated: boolean | null;
    loading: boolean;
  }>({ isAuthenticated: null, loading: true });

  const checkAuth = useCallback(async () => {
    try {
      const token = await tokenManager.getToken();
      const user = await tokenManager.getUser();
      const authenticated = !!(token && user);
      setState({ isAuthenticated: authenticated, loading: false });

      if (authenticated) {
        await socketService.connect();

        try {
          const meshManager = new MeshManager();
          await meshManager.initialize(user!.id);
          setMeshManager(meshManager);
          NetworkMonitor.start();

          const unsubNet = NetworkMonitor.onStatusChange((connected) => {
            meshManager.setInternetAvailable(connected);
          });

          const unsubApp = BackgroundMeshService.setupAppStateListener(meshManager);
        } catch (meshError) {
          console.warn('[Mesh] Initialization skipped:', meshError);
        }
      }
    } catch {
      setState({ isAuthenticated: false, loading: false });
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, []);

  return { ...state, checkAuth };
}

function RootLayout() {
  const { isAuthenticated, loading, checkAuth } = useAuth();
  const segments = useSegments();
  const prevSegment = useRef(segments[0]);

  useEffect(() => {
    if (loading) return;

    const current = segments[0];
    const prev = prevSegment.current;
    prevSegment.current = current;

    const inAuthGroup = current === 'auth';
    const wasInAuth = prev === 'auth';

    if (wasInAuth && !inAuthGroup) {
      checkAuth().then(() => {});
      return;
    }

    if (!isAuthenticated && !inAuthGroup) {
      router.replace('/auth/login');
    } else if (isAuthenticated && inAuthGroup) {
      router.replace('/');
    }
  }, [isAuthenticated, loading, segments, checkAuth]);

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: COLORS.primary,
        }}
      >
        <ActivityIndicator size="large" color="#fff" />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style={isAuthenticated ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="auth/login" options={{ animation: 'fade' }} />
        <Stack.Screen name="auth/register" options={{ title: 'Create Account' }} />
        <Stack.Screen name="(app)" options={{ animation: 'fade' }} />
      </Stack>
    </GestureHandlerRootView>
  );
}

export default RootLayout;
