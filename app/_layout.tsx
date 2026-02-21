import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="recipe/[id]"
          options={{ presentation: 'card', headerShown: false }}
        />
        <Stack.Screen
          name="add-recipe"
          options={{ presentation: 'modal', headerShown: false }}
        />
        <Stack.Screen
          name="settings"
          options={{ presentation: 'modal', headerShown: false }}
        />
      </Stack>
    </>
  );
}
