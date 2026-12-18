import type { ImageSourcePropType } from 'react-native'
import type { CardStyleId } from '@/domain/cardStyles'

export const cardStyles = {
  purple: { name: 'Roxinho', 
    text: 'white', 
    image: require('../../assets/cards/purple.png') },

  graphite: { name: 'Grafite', 
    text: 'white', 
    image: require('../../assets/cards/graphite.png') },

  orange: { name: 'Laranja', 
    text: 'white', 
    image: require('../../assets/cards/orange.png') },

  blue: { name: 'Azul', 
    text: 'white', 
    image: require('../../assets/cards/blue.png') },

  red: { name: 'Vermelho', 
    text: 'white', 
    image: require('../../assets/cards/red.png') },

  green: { name: 'Verde', 
    text: 'white', 
    image: require('../../assets/cards/green.png') },

  pink: { name: 'Rosa', 
    text: 'white', 
    image: require('../../assets/cards/pink.png') },

  silver: { name: 'Prata', 
    text: '#272942', 
    image: require('../../assets/cards/silver.png') },

  navy: { name: 'Marinho', 
    text: 'white', 
    image: require('../../assets/cards/navy.png') },

  yellow: { name: 'Amarelo', 
    text: '#262748', 
    image: require('../../assets/cards/yellow.png') },

  gold: { name: 'Dourado', 
    text: 'white', 
    image: require('../../assets/cards/gold.png') },

  wine: { name: 'Vinho', 
    text: 'white', 
    image: require('../../assets/cards/wine.png') },

  aurora: { name: 'Aurora', 
    text: 'white', 
    image: require('../../assets/cards/aurora.png') },

  lavender: { name: 'Lavanda', 
    text: '#30234d', 
    image: require('../../assets/cards/lavender.png') },
  
  turquoise: {
    name: 'Turquesa',
    text: 'white',
    image: require('../../assets/cards/turquoise.png'),
  },
  garden: { name: 'Jardim', 
    text: '#50283e', 
    image: require('../../assets/cards/garden.png') },

  black: { name: 'Preto', 
    text: 'white', 
    image: require('../../assets/cards/black.png') },

  white: { name: 'Branco',
     text: '#373246', 
     image: require('../../assets/cards/white.png') },

} satisfies Record<CardStyleId, { name: string; text: string; image: ImageSourcePropType }>
