'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useFsColor } from '@/components/pong/firstscreen/MobilePostNav'
import './about.css'

export type AboutChapter = { title: string; html: string }

/**
 * 어바웃: 노션의 큰 제목마다 한 장씩, 버튼 없이 넘기는 책.
 * 화면 오른쪽을 누르면 다음 장, 왼쪽은 이전 장. 키보드 ←, → 도 돼요.
 * 한 장 안은 큰 글씨 한 문단처럼 보여요.
 */
export function AboutBook({ chapters }: { chapters: AboutChapter[] }) {
  useFsColor()
  const [i, setI] = useState(0)
  const [phase, setPhase] = useState<'' | 'gn' | 'gp'>('')
  const [side, setSide] = useState<0 | -1 | 1>(0)
  const [hover, setHover] = useState(false)
  const busy = useRef(false)
  const cur = useRef<HTMLDivElement>(null)
  const page = useRef<HTMLDivElement>(null)
  const n = chapters.length

  const go = useCallback(
    (d: 1 | -1) => {
      const to = i + d
      if (busy.current || to < 0 || to >= n) return
      busy.current = true
      setPhase(d > 0 ? 'gn' : 'gp')
      window.setTimeout(() => {
        setI(to)
        setPhase(d > 0 ? 'gp' : 'gn')
        page.current?.scrollTo(0, 0)
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            setPhase('')
            busy.current = false
          }),
        )
      }, 280)
    },
    [i, n],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1)
      else if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go])

  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    const r = e.currentTarget.getBoundingClientRect()
    setSide(e.clientX - r.left > r.width / 2 ? 1 : -1)
    setHover(true)
    if (cur.current) cur.current.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -50%)`
  }

  const onClick = (e: React.MouseEvent) => {
    // 글 안의 링크나 고른 글자는 그대로 둬요
    if ((e.target as HTMLElement).closest('a, button, input, summary, details, img')) return
    if (window.getSelection()?.toString()) return
    const r = e.currentTarget.getBoundingClientRect()
    go(e.clientX - r.left > r.width / 2 ? 1 : -1)
  }

  const label =
    side > 0
      ? i < n - 1 ? `다음 장 · ${chapters[i + 1].title}` : '마지막 장이에요'
      : i > 0 ? `이전 장 · ${chapters[i - 1].title}` : '첫 장이에요'

  const c = chapters[i]
  const num = String(i + 1).padStart(2, '0')

  return (
    <section
      className="ab-book"
      aria-roledescription="책"
      onPointerMove={onMove}
      onPointerLeave={() => setHover(false)}
      onClick={onClick}
    >
      <div className={`ab-glow l${hover && side < 0 && i > 0 ? ' on' : ''}`} aria-hidden />
      <div className={`ab-glow r${hover && side > 0 && i < n - 1 ? ' on' : ''}`} aria-hidden />
      {/* 폰: 화면 양옆의 작은 그라데이션 원이 누르는 곳을 알려줘요 */}
      {i > 0 && <span className="ab-dot l" aria-hidden />}
      {i < n - 1 && <span className="ab-dot r" aria-hidden />}
      <div ref={page} className={`ab-page ${phase}`} aria-live="polite">
        <div className="ab-label">
          <b>{num}</b>
          <span>{c.title}</span>
        </div>
        <div className="ab-text pg-body" dangerouslySetInnerHTML={{ __html: c.html }} />
      </div>
      <div className="ab-foot">
        <span>
          {i + 1} / {n}
        </span>
        <span className="ab-hint">
          <span className="ab-desk">오른쪽을 누르면 다음, 왼쪽은 이전</span>
          <span className="ab-touch">오른쪽을 톡 하면 다음, 왼쪽은 이전</span>
        </span>
        <span className="ab-sr">
          <button type="button" onClick={() => go(-1)} disabled={i === 0}>
            이전 장
          </button>
          <button type="button" onClick={() => go(1)} disabled={i === n - 1}>
            다음 장
          </button>
        </span>
      </div>
      <div ref={cur} className={`ab-cur${hover ? ' on' : ''}`} aria-hidden>
        {label}
      </div>
    </section>
  )
}
