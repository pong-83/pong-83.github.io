'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { COLORS_FS } from './engine'
import { REROLL_EVENT } from '@/config/pong'

type Near = { slug: string; title: string } | undefined

export const FROM_HOME_KEY = 'pong-from-home'
export const COLOR_KEY = 'pong-fs-ci'
const SLIDE_KEY = 'pong-slide'

/** 홈에서 고른 색을 글 페이지에도 이어 써요 (없으면 첫 번째 색) */
export function useFsColor() {
  useEffect(() => {
    let ci = 0
    try {
      ci = Number(sessionStorage.getItem(COLOR_KEY)) || 0
    } catch {}
    const el = document.documentElement
    const paint = () => {
      const c = COLORS_FS[ci] || COLORS_FS[0]
      el.style.setProperty('--c1', c.c1)
      el.style.setProperty('--ink', c.ink)
    }
    paint()
    // 글 페이지에서 별을 누르면 다음 색으로
    const onReroll = () => {
      ci = (ci + 1) % COLORS_FS.length
      try {
        sessionStorage.setItem(COLOR_KEY, String(ci))
      } catch {}
      paint()
    }
    window.addEventListener(REROLL_EVENT, onReroll)
    return () => {
      window.removeEventListener(REROLL_EVENT, onReroll)
      el.style.removeProperty('--c1')
      el.style.removeProperty('--ink')
    }
  }, [])
}

/**
 * 폰 글 페이지: 위에 '← 목록' 바(내리면 숨고 올리면 나와요)와 옆으로 밀어 이전·다음 글로 넘기기.
 * 옆으로 넘길 때는 기록을 바꿔치기해서, 뒤로 가기 한 번이면 목록으로 돌아가요.
 */
export function MobilePostNav({ prev, next }: { prev: Near; next: Near }) {
  const router = useRouter()
  const [hide, setHide] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  useFsColor()

  // 옆에서 넘어왔으면 그쪽에서 미끄러져 들어와요
  useEffect(() => {
    let dir: string | null = null
    try {
      dir = sessionStorage.getItem(SLIDE_KEY)
      sessionStorage.removeItem(SLIDE_KEY)
    } catch {}
    if (dir !== 'l' && dir !== 'r') return
    const b = document.body
    b.classList.add(`pm-s${dir}`)
    const t = window.setTimeout(() => b.classList.remove(`pm-s${dir}`), 450)
    return () => {
      window.clearTimeout(t)
      b.classList.remove('pm-sl', 'pm-sr')
    }
  }, [])

  useEffect(() => {
    let ly = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      if (y > ly + 4 && y > 120) setHide(true)
      else if (y < ly - 4) setHide(false)
      setScrolled(y > 30)
      ly = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    let sx = -1
    let sy = 0
    const onStart = (e: TouchEvent) => {
      const t = e.touches[0]
      const el = e.target as HTMLElement | null
      // 화면 가장자리(브라우저 뒤로 가기)나 옆으로 스크롤되는 코드·표 위에서는 넘기지 않아요
      const blocked = el?.closest('pre, table, .katex-display, .pg-zoom, input, textarea')
      sx = !blocked && t.clientX > 24 && t.clientX < window.innerWidth - 24 && window.innerWidth < 1024 ? t.clientX : -1
      sy = t.clientY
    }
    const onEnd = (e: TouchEvent) => {
      if (sx < 0) return
      const t = e.changedTouches[0]
      const dx = t.clientX - sx
      const dy = t.clientY - sy
      sx = -1
      if (Math.abs(dx) <= 60 || Math.abs(dy) >= 45) return
      const near = dx < 0 ? next : prev
      if (!near) return
      try {
        sessionStorage.setItem(SLIDE_KEY, dx < 0 ? 'l' : 'r')
      } catch {}
      router.replace(`/posts/${near.slug}/`)
    }
    document.addEventListener('touchstart', onStart, { passive: true })
    document.addEventListener('touchend', onEnd, { passive: true })
    return () => {
      document.removeEventListener('touchstart', onStart)
      document.removeEventListener('touchend', onEnd)
    }
  }, [prev, next, router])

  const back = () => {
    let fromHome = false
    try {
      fromHome = sessionStorage.getItem(FROM_HOME_KEY) === '1'
    } catch {}
    if (fromHome && window.history.length > 1) router.back()
    else router.push('/')
  }

  return (
    <div className={`pm-bar${hide ? ' hide' : ''}${scrolled ? ' scrolled' : ''}`}>
      <button type="button" onClick={back}>
        ← 목록
      </button>
    </div>
  )
}

/** 글 끝: 앞뒤 글 제목. 제목이 두 줄이 돼도 화살표는 첫 줄에 맞춰요 */
export function MobilePostEnd({ prev, next }: { prev: Near; next: Near }) {
  if (!prev && !next) return null
  const tap = (dir: 'l' | 'r') => {
    try {
      sessionStorage.setItem(SLIDE_KEY, dir)
    } catch {}
  }
  return (
    <nav className="pm-end" aria-label="이전 글, 다음 글">
      {prev ? (
        <Link href={`/posts/${prev.slug}/`} replace onClick={() => tap('r')}>
          <i aria-hidden="true">‹</i>
          <em>{prev.title}</em>
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link href={`/posts/${next.slug}/`} replace onClick={() => tap('l')}>
          <em>{next.title}</em>
          <i aria-hidden="true">›</i>
        </Link>
      ) : (
        <span />
      )}
    </nav>
  )
}
