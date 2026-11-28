import { Stack, useLocalSearchParams } from 'expo-router'
import { useCallback, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import type { ProcessFlip } from '@ge/engine'
import { useMarket } from '../../api/useMarket'
import { EmptyState } from '../../components/ListStates'
import { FlipListScreen } from '../../components/FlipListScreen'
import { NumberField, toInt } from '../../components/NumberField'
import { ProcessFlipRow } from '../../components/ProcessFlipRow'
import { ScreenHeader } from '../../components/ScreenHeader'
import { Tabs } from '../../components/Tabs'
import { METHODS, useRankedProcess, type MethodDef, type ProcessSort } from '../../lib/methods'
import { useTheme } from '../../theme/ThemeProvider'
import { space } from '../../theme/tokens'

function isMethodKey (key: unknown): key is string {
  return typeof key === 'string' && Object.hasOwn(METHODS, key)
}

const clampLevel = (n: number | null, max: number): number | null => (n === null ? null : Math.min(n, max))

function MethodList ({ method }: { method: MethodDef }) {
  const market = useMarket()
  const { palette } = useTheme()
  const [sortBy, setSortBy] = useState<ProcessSort>(method.defaultSort)
  const [query, setQuery] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)
  const [levelText, setLevelText] = useState('')
  const level = method.level ? clampLevel(toInt(levelText), method.level.max) : null
  const { flips, total } = useRankedProcess(market.market, method, sortBy, query, level)
  const onToggle = useCallback((id: string) => setOpenId(prev => (prev === id ? null : id)), [])

  return (
    <FlipListScreen<ProcessFlip>
      market={market}
      header={
        <ScreenHeader inset={false} meta={market.market ? `${total} profitable now` : undefined} search={{ value: query, onChange: setQuery, placeholder: 'Search' }}>
          {method.level ? (
            <View style={styles.level}>
              <NumberField label={`${method.level.label} level`} value={levelText} onChange={setLevelText} />
              <Text style={[styles.levelNote, { color: palette.muted }]}>{level ? `Armour stand price at level ${level}` : 'Blank: NPC full price'}</Text>
            </View>
          ) : null}
          <Tabs options={method.sorts} value={sortBy} onChange={setSortBy} />
        </ScreenHeader>
      }
      data={flips}
      keyOf={f => f.id}
      extraData={`${openId}:${sortBy}`}
      renderRow={f => <ProcessFlipRow flip={f} sortBy={sortBy} expanded={openId === f.id} onToggle={onToggle} />}
      empty={{ title: query ? 'Nothing matches' : 'Nothing profitable right now', body: 'Prices move all day. Pull down to refresh.' }}
      footer={<Text style={[styles.note, { color: palette.muted }]}>{method.blurb}{method.requirements ? `\nRequires: ${method.requirements}` : ''}</Text>}
    />
  )
}

export default function MethodScreen () {
  const { method } = useLocalSearchParams<{ method: string }>()
  if (!isMethodKey(method)) {
    return (
      <>
        <Stack.Screen options={{ title: 'Not found' }} />
        <EmptyState title="Unknown tool" body="Go back and pick a tool from the list." />
      </>
    )
  }
  return (
    <>
      <Stack.Screen options={{ title: METHODS[method].title }} />
      <MethodList key={method} method={METHODS[method]} />
    </>
  )
}

const styles = StyleSheet.create({
  level: { paddingHorizontal: space.lg, paddingBottom: space.sm, gap: 4 },
  levelNote: { fontSize: 12.5 },
  note: { fontSize: 12.5, textAlign: 'center', padding: 20, lineHeight: 18 }
})
