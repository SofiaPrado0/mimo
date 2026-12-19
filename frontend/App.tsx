import { useState } from 'react'
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { useFonts } from 'expo-font'
import { Frame } from '@/components/Frame'
import { WelcomeScreen } from '@/features/profiles/WelcomeScreen'
import { Workspace } from '@/navigation/Workspace'
import { CategoriesProvider } from '@/state/CategoriesProvider'
import { FamilyProvider, useFamily } from '@/state/FamilyProvider'
import { WorkspaceProvider } from '@/state/WorkspaceProvider'
import { ThemeProvider } from '@/theme/ThemeProvider'
import { fonts } from '@/theme/fonts'

function ProfileGate() {
  const { family, warning, dismissWarning } = useFamily()
  const profile = family.profiles.find((p) => p.id === family.activeId)
  const [creating, setCreating] = useState(false)
  return (
    <>
      {warning ? (
        <View style={styles.warning}>
          <Text style={styles.warningText} accessibilityRole="alert">
            {warning}
          </Text>
          <Text style={styles.dismiss} accessibilityRole="button" onPress={dismissWarning}>
            ×
          </Text>
        </View>
      ) : null}
      {!profile || creating ? (
        <WelcomeScreen current={profile} onFinish={() => setCreating(false)} />
      ) : (
        <ThemeProvider id={profile.themeId}>
          <Frame>
            <WorkspaceProvider
              key={profile.id}
              profile={profile}
              createProfile={() => setCreating(true)}
            >
              <Workspace />
            </WorkspaceProvider>
          </Frame>
        </ThemeProvider>
      )}
    </>
  )
}

export default function App() {
  const [ready, error] = useFonts(fonts)
  if (!ready)
    return (
      <View style={styles.loading}>
        {error ? (
          <Text>Não foi possível carregar as fontes. Reabra o Mimo.</Text>
        ) : (
          <ActivityIndicator size="large" color="#b41b41" />
        )}
      </View>
    )
  return (
    <SafeAreaProvider>
      <CategoriesProvider>
        <FamilyProvider>
          <ProfileGate />
        </FamilyProvider>
      </CategoriesProvider>
    </SafeAreaProvider>
  )
}

const styles = StyleSheet.create({
  warning: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#ffe2e9',
  },
  warningText: { flex: 1, color: '#65122a', fontSize: 13 },
  dismiss: { color: '#65122a', fontSize: 20, paddingHorizontal: 6 },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff0f5',
    padding: 25,
  },
})
