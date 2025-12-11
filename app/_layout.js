// app/_layout.js - Layout principal de l'application
import { Stack } from 'expo-router';
import { AuthProvider } from './components/AuthProvider';
import { View, ActivityIndicator, StyleSheet } from 'react-native';

// Composant principal de layout
export default function RootLayout() {
  return (
    <AuthProvider>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: '#FF6B00' },
          headerTintColor: '#FFFFFF',
          headerTitleStyle: { fontWeight: 'bold' }
        }}
      >
        <Stack.Screen name="index" options={{ title: 'Abidjan Social' }} />
        <Stack.Screen name="auth" options={{ headerShown: false }} />
        <Stack.Screen name="events" options={{ title: 'Événements' }} />
      </Stack>
    </AuthProvider>
  );
}

// Styles pour les indicateurs de chargement
const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
});