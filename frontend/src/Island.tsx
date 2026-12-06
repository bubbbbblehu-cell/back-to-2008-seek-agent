import type { CSSProperties } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { AnimatedActor } from './AnimatedActor'
import { islandArt, islandResidents } from './data/animation'
import { assetUrl } from './sceneAssets'

export function Island() {
  const reduceMotion = useReducedMotion()
  const size = {
    '--scene-ratio': islandArt.width / islandArt.height,
    '--parallax-art': `url("${assetUrl(islandArt.image)}")`,
  } as CSSProperties

  return (
    <motion.section
      className="scene-frame island-frame"
      aria-label="暖风邮岛"
      style={size}
      initial={{ opacity: 0, scale: reduceMotion ? 1 : 0.99 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.24 }}
    >
      <div className="parallax-canvas">
        <img className="scene-art" src={assetUrl(islandArt.image)} alt="暖风邮岛的沙滩、邮局和小码头" width={islandArt.width} height={islandArt.height} draggable={false} />
        {islandResidents.map(resident => (
          <AnimatedActor
            key={resident.name}
            route={resident.route}
            imageWidth={islandArt.width}
            imageHeight={islandArt.height}
            width={110}
            startOffset={resident.offset}
            name={resident.name}
            lines={resident.lines}
            tone={resident.tone}
          />
        ))}
      </div>
      <p className="island-title">暖风邮岛</p>
    </motion.section>
  )
}
