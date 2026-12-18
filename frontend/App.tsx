import { useState } from 'react'
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { useFonts } from 'expo-font'
import { Frame } from '@/components/Frame'
import { WelcomeScreen } from '@/features/profiles/WelcomeScreen'
import { Workspace } from '@/navigation/Workspace'
import { FamilyProvider, useFamily } from '@/state/FamilyProvider'
import { WorkspaceProvider } from '@/state/WorkspaceProvider'
import { ThemeProvider } from '@/theme/ThemeProvider'
import { fonts } from '@/theme/fonts'

function ProfileGate() {
  const { family } = useFamily()
  const profile = family.profiles.find((p) => p.id === family.activeId)
  const [creating, setCreating] = useState(false)
  if (!profile || creating)
    return <WelcomeScreen current={profile} onFinish={() => setCreating(false)} />
  return (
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
      <FamilyProvider>
        <ProfileGate />
      </FamilyProvider>
    </SafeAreaProvider>
  )
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff0f5',
    padding: 25,
  },
})
