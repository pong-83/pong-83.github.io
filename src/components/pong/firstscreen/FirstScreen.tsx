'use client'

import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent } from 'react'
import Link from 'next/link'
import type { PostListItem } from '@/services/notion/types'
import { COLORS_FS, startBackground } from './engine'
import { COLOR_KEY, FROM_HOME_KEY } from './MobilePostNav'
import { REROLL_EVENT } from '@/config/pong'

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || ''
const WIDE = '(min-width: 1024px)'

export interface FsLink {
  key: string
  label: string
  href: string
}

interface Folder {
  id: string
  label: string
}

interface FirstScreenProps {
  posts: PostListItem[]
  heading: [string, string]
  sub?: string
  bio?: string
  links: FsLink[]
  now?: string
  folders: Folder[]
  filter: string
  onFilter: (id: string) => void
}

function formatDate(value?: string): string {
  const m = value?.match(/^(\d{4})-(\d{2})-(\d{2})/)
  return m ? `${m[1]}.${m[2]}.${m[3]}` : ''
}

/** 링크 아이콘 (선 아이콘만, 이름은 마우스를 올리면 떠요) */
function LinkIcon({ k }: { k: string }) {
  const p = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true }
  switch (k) {
    case 'email':
      return (
        <svg {...p}>
          <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
          <path d="M3.8 7 12 13l8.2-6" />
        </svg>
      )
    case 'instagram':
      return (
        <svg {...p}>
          <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.2" cy="6.8" r=".9" fill="currentColor" stroke="none" />
        </svg>
      )
    case 'github':
      return (
        <svg {...p}>
          <path d="M9 19.5c-4 1.2-4-2-5.6-2.4M15 21.5v-3.2c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.3 4.3 0 0 0-.1-3.2s-1-.3-3.4 1.3a11.6 11.6 0 0 0-6.2 0C6.6 3.6 5.6 3.9 5.6 3.9a4.3 4.3 0 0 0-.1 3.2A4.6 4.6 0 0 0 4.2 10.3c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2v3.2" />
        </svg>
      )
    case 'youtube':
      return (
        <svg {...p}>
          <rect x="2.5" y="5.5" width="19" height="13" rx="4" />
          <path d="M10 9.2v5.6l4.8-2.8z" fill="currentColor" stroke="none" />
        </svg>
      )
    default:
      return (
        <svg {...p}>
          <path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1" />
          <path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" />
        </svg>
      )
  }
}

interface CardBody {
  slug: string
  html: string
  cover?: string
  failed?: boolean
}

/** 글 페이지(정적 HTML)를 받아서 본문만 꺼내 카드에 넣어요 */
async function loadBody(slug: string): Promise<CardBody> {
  try {
    const res = await fetch(`${BASE}/posts/${slug}/`)
    if (!res.ok) throw new Error(String(res.status))
    const doc = new DOMParser().parseFromString(await res.text(), 'text/html')
    const art = doc.querySelector('.pg-article')
    if (!art) throw new Error('no article')
    art.querySelectorAll('details.pg-toc-m, script').forEach((n) => n.remove())
    // 수식은 글 페이지처럼 KaTeX로 그려서 넣어요 (수식이 있을 때만 불러와요)
    const eqs = art.querySelectorAll<HTMLElement>('.katex-equation[data-latex]')
    if (eqs.length) {
      const { default: katex } = await import('katex')
      eqs.forEach((el) => {
        el.innerHTML = katex.renderToString(el.dataset.latex || '', { displayMode: true, throwOnError: false, output: 'html', strict: false, trust: false })
      })
    }
    const cover = doc.querySelector<HTMLImageElement>('.pg-cover img')?.getAttribute('src') || undefined
    return { slug, html: art.innerHTML, cover }
  } catch {
    return { slug, html: '', failed: true }
  }
}

export function FirstScreen({ posts, heading, sub, bio, links, now, folders, filter, onFilter }: FirstScreenProps) {
  // 색 3개 × 배경 2개 중 하나. 서버 HTML과 어긋나지 않게 화면에 붙은 뒤에 골라요
  const [pick, setPick] = useState<{ ci: number; vi: number } | null>(null)
  useEffect(() => {
    const p = { ci: Math.floor(Math.random() * COLORS_FS.length), vi: Math.floor(Math.random() * 2) }
    setPick(p)
    try {
      sessionStorage.setItem(COLOR_KEY, String(p.ci))
      sessionStorage.removeItem(FROM_HOME_KEY)
    } catch {}
  }, [])
  const color = COLORS_FS[pick?.ci ?? 0]
  // 머리말의 별을 누르면 색 3개 × 배경 2개를 차례로 넘겨요
  useEffect(() => {
    const onReroll = () =>
      setPick((p) => {
        const k = ((p ? p.ci * 2 + p.vi : 0) + 1) % (COLORS_FS.length * 2)
        const n = { ci: Math.floor(k / 2), vi: k % 2 }
        try {
          sessionStorage.setItem(COLOR_KEY, String(n.ci))
        } catch {}
        return n
      })
    window.addEventListener(REROLL_EVENT, onReroll)
    return () => window.removeEventListener(REROLL_EVENT, onReroll)
  }, [])

  const rootRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const engine = useRef<ReturnType<typeof startBackground> | null>(null)

  useEffect(() => {
    if (!pick || !canvasRef.current || !rootRef.current) return
    const e = startBackground(canvasRef.current, rootRef.current, { ci: pick.ci, vi: pick.vi, base: `${BASE}/images/fs/` })
    engine.current = e
    // 첫 화면을 지나 아래로 내려가면 배경을 멈추고 숨겨요
    const io = new IntersectionObserver(([en]) => {
      const off = !en.isIntersecting
      e.setHidden(off)
      rootRef.current?.classList.toggle('fs-away', off)
    })
    io.observe(rootRef.current)
    return () => {
      io.disconnect()
      e.destroy()
      engine.current = null
    }
  }, [pick])

  const visible = posts.filter((p) => filter === 'all' || p.label === filter)

  // 넓은 화면: 글을 누르면 오른쪽에 카드로 열어요. 좁은 화면은 그냥 글 페이지로 가요
  const [open, setOpen] = useState<string | null>(null)
  const [body, setBody] = useState<CardBody | null>(null)
  const cache = useRef(new Map<string, CardBody>())
  const readerRef = useRef<HTMLElement>(null)
  const openPost = useCallback((slug: string) => {
    setOpen(slug)
    engine.current?.setReading(true)
    const hit = cache.current.get(slug)
    setBody(hit || null)
    if (!hit)
      loadBody(slug).then((b) => {
        if (!b.failed) cache.current.set(slug, b)
        setBody((cur) => (cur && cur.slug !== slug ? cur : b))
      })
    readerRef.current?.scrollTo({ top: 0 })
  }, [])
  const close = useCallback(() => {
    setOpen(null)
    engine.current?.setReading(false)
  }, [])
  // 카드를 연 채로 창을 좁히면 카드를 닫아요 (좁은 화면엔 카드가 없어서 배경만 사라져 보여요)
  useEffect(() => {
    if (!open) return
    const mq = window.matchMedia(WIDE)
    const onChange = () => !mq.matches && close()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [open, close])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, close])
  const onRow = (e: ReactMouseEvent<HTMLAnchorElement>, slug: string) => {
    if (!window.matchMedia(WIDE).matches) {
      try {
        sessionStorage.setItem(FROM_HOME_KEY, '1')
      } catch {}
      return
    }
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
    e.preventDefault()
    openPost(slug)
  }

  const cur = open ? posts.find((p) => p.slug === open) : undefined
  const curIdx = cur ? posts.indexOf(cur) : -1
  const next = curIdx >= 0 ? posts[curIdx + 1] : undefined
  const prev = curIdx > 0 ? posts[curIdx - 1] : undefined
  const shown = body && body.slug === open ? body : null

  const style = { '--c1': color.c1, '--ink': color.ink } as CSSProperties

  return (
    <div ref={rootRef} className={`fs-root${open ? ' reading' : ''}${pick ? ' ready' : ''}`} style={style}>
      <canvas ref={canvasRef} className="fs-bg" aria-hidden="true" />

      <div className="pg-wrap fs-wrap">
        <section className="fs-intro" id="about">
          <h1 className="fs-title">
            {heading[0]}
            {heading[1] && <span> {heading[1]}</span>}
          </h1>
          {sub && <p className="fs-sub">{sub}</p>}
          {bio && <p className="fs-bio">{bio}</p>}
          <div className="fs-links">
            {links.map((l) => (
              <a
                key={l.key}
                href={l.href}
                aria-label={l.label}
                title={l.label}
                {...(l.key === 'email' ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
              >
                <LinkIcon k={l.key} />
              </a>
            ))}
            {now && <span className="fs-now">{now}</span>}
          </div>
        </section>

        <section id="posts" className="fs-posts">
          {folders.length > 1 && (
            <nav className="fs-tabs" aria-label="카테고리">
              {folders.map((f) => (
                <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => onFilter(f.id)}>
                  {f.label}
                </button>
              ))}
            </nav>
          )}
          <ul className="fs-list">
            {visible.map((p) => (
              <li key={p.slug} className={p.slug === open ? 'cur' : undefined}>
                <Link href={`/posts/${p.slug}/`} onClick={(e) => onRow(e, p.slug)}>
                  <span className="t">{p.title}</span>
                  <time>{formatDate(p.date)}</time>
                </Link>
              </li>
            ))}
            {visible.length === 0 && <li className="fs-empty">아직 올린 글이 없어요</li>}
          </ul>
        </section>
      </div>

      <article ref={readerRef} className="fs-reader" aria-live="polite" aria-hidden={!open}>
        <div className="top">
          <span>
            {cur?.label ? `${cur.label} · ` : ''}
            {formatDate(cur?.date)}
          </span>
          <button type="button" className="x" onClick={close} tabIndex={open ? 0 : -1}>
            닫기 ✕
          </button>
        </div>
        <h2>{cur?.title}</h2>
        {cur?.description && <p className="lede">{cur.description}</p>}
        {shown?.cover && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="cover" src={shown.cover} alt="" referrerPolicy="no-referrer" />
        )}
        {shown ? (
          shown.failed ? (
            <p className="fs-wait">본문을 불러오지 못했어요. 아래에서 글 페이지로 가서 읽어 주세요.</p>
          ) : (
            <div className="pg-body fs-body" dangerouslySetInnerHTML={{ __html: shown.html }} />
          )
        ) : (
          open && <p className="fs-wait">불러오는 중…</p>
        )}
        <div className="nav">
          {prev ? (
            <button type="button" className="pv" onClick={() => openPost(prev.slug)} tabIndex={open ? 0 : -1}>
              ← 이전 글 · {prev.title}
            </button>
          ) : (
            <span />
          )}
          {cur ? (
            <Link href={`/posts/${cur.slug}/`} className="pg" tabIndex={open ? 0 : -1}>
              글 페이지로 ↗
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <button type="button" className="nx" onClick={() => openPost(next.slug)} tabIndex={open ? 0 : -1}>
              다음 글 · {next.title} →
            </button>
          ) : (
            <span />
          )}
        </div>
      </article>
    </div>
  )
}
