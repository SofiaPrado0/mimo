import { useEffect } from 'react'
import { BackHandler, ScrollView, StyleSheet, useWindowDimensions } from 'react-native'
import { CardsScreen } from '@/features/cards/CardsScreen'
import { HomeScreen } from '@/features/home/HomeScreen'
import { SummaryScreen } from '@/features/summary/SummaryScreen'
import { TransactionsScreen } from '@/features/transactions/TransactionsScreen'
import { useWorkspace } from '@/state/WorkspaceProvider'
import { Header } from './Header'
import { SheetRouter } from './SheetRouter'
import { TabBar } from './TabBar'

const screens = { home: HomeScreen, cards: CardsScreen, stats: SummaryScreen }

export function Workspace() {
  const compact = useWindowDimensions().height < 700
  const { tab, navigate, month } = useWorkspace()
  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      if (tab === 'home') return false
      navigate('home')
      return true
    })
    return () => listener.remove()
  }, [tab, navigate])

  const Screen = tab === 'list' ? null : screens[tab]

  return (
    <>
      <Header />
      {Screen ? (
        <ScrollView
          key={tab + month}
          style={styles.page}
          contentContainerStyle={[styles.content, compact && styles.compact]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Screen />
        </ScrollView>
      ) : (
        <TransactionsScreen key={month} />
      )}
      <TabBar />
      <SheetRouter />
    </>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 24, gap: 17 },
  compact: { gap: 9, paddingTop: 2 },
})
