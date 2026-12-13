'use client'

import { usePathname } from 'next/navigation'
import { Star } from './Star'
import { NightWindow } from './NightWindow'

export function PongFooter({ name }: { name: string }) {
  const pathname = usePathname()
  const isHome = pathname === '/' || pathname === ''
  const year = new Date().getFullYear()

  if (isHome) {
    // 첫 화면 꼬리말: 왼쪽에 밤 창문과 퐁, 오른쪽에 저작권과 맨 위로
    return (
      <footer className="pg-wrap pg-foot">
        <div className="pg-foot-in" style={{ alignItems: 'center' }}>
          <NightWindow />
          <span style={{ display: 'flex', gap: 24 }}>
            <span>© {year}</span>
            <a href="#top" className="pg-ul">TOP ↑</a>
          </span>
        </div>
      </footer>
    )
  }

  return (
    <footer className="pg-wrap pg-foot">
      <div className="pg-foot-in" style={{ paddingTop: 20, alignItems: 'center' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          {name}
          <Star size={10} /> © {year}
        </span>
        <NightWindow />
        <span style={{ display: 'flex', gap: 24 }}>
          <a href="#top" className="pg-ul">TOP ↑</a>
        </span>
      </div>
    </footer>
  )
}
