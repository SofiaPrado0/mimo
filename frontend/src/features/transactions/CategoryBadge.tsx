import { Image, View } from 'react-native'
import { categories, type CategoryId } from '@/domain/categories'
import { categoryArt } from '@/theme/categoryArt'
import { useTheme } from '@/theme/ThemeProvider'

export function CategoryBadge({ id, size = 42 }: { id: CategoryId; size?: number }) {
  const { dark } = useTheme()
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: dark ? '#35131e' : categories[id].background,
        borderWidth: dark ? 1.5 : 0,
        borderColor: '#792333',
      }}
    >
      <Image
        source={dark ? categoryArt[id].dark : categoryArt[id].light}
        resizeMode="contain"
        style={{ width: size * 0.7, height: size * 0.7 }}
      />
    </View>
  )
}
