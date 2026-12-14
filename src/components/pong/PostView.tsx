'use client'

import { memo, useEffect, useState } from 'react'
import Link from 'next/link'
import type { PostSection } from '@/lib/sections'
import type { PostListItem } from '@/services/notion/types'
import { FoldToggles } from './FoldToggles'
import { MobilePostNav, MobilePostEnd } from './firstscreen/MobilePostNav'
import './firstscreen/firstscreen.css'

/**
 * 본문 HTML 을 한 번만 그려요.
 * 스크롤할 때마다 읽은 % 가 바뀌어 화면이 다시 그려지는데, 그때마다 본문을 통째로 새로 넣으면
 * 이미지가 사라졌다 다시 불러와지면서 글이 튀어요. 내용이 같으면 다시 그리지 않게 막아요.
 */
const HtmlBody = memo(function HtmlBody({ className, html }: { className: string; html: string }) {
  return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />
})

interface PostViewProps {
  slug: string
  title: string
  label?: string
  date?: string
  description?: string
  coverImageUrl?: string
  tags: string[]
  introHtml: string
  sections: PostSection[]
  readMinutes: number
  more: PostListItem[]
  prevPost?: { slug: string; title: string }
  nextPost?: { slug: string; title: string }
  children?: React.ReactNode
}


function formatDate(value?: string): string {
  const m = value?.match(/^(\d{4})-(\d{2})-(\d{2})/)
  return m ? `${m[1]}.${m[2]}.${m[3]}` : ''
}

function Wavy({ text }: { text: string }) {
  return (
    <h2 className="pg-wavy" aria-label={text}>
      {Array.from(text).map((c, i) => (
        <span key={i} aria-hidden="true" style={{ animationDelay: `${(i * 0.07).toFixed(2)}s` }}>
          {c}
        </span>
      ))}
    </h2>
  )
}

export function PostView({
  title,
  label,
  date,
  description,
  coverImageUrl,
  tags,
  introHtml,
  sections,
  prevPost,
  nextPost,
  children,
}: PostViewProps) {
  const [pct, setPct] = useState(0)
  const [zoom, setZoom] = useState<string | null>(null)

  // 읽은 만큼 채우기 + 지금 읽는 섹션 표시
  // 손가락으로 쓰는 기기에는 마우스 올리기가 없어서, 섹션이 화면에 들어올 때 소제목 효과를 한 번 보여줘요.
  // 클래스만 붙여서 다시 그리지 않아요(본문 이미지가 다시 불리지 않게)
  useEffect(() => {
    if (!window.matchMedia('(hover: none)').matches || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue
          e.target.classList.add('seen')
          io.unobserve(e.target)
        }
      },
      { rootMargin: '0px 0px -35% 0px' }
    )
    document.querySelectorAll('.pg-sec').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [sections])

  useEffect(() => {
    const onScroll = () => {
      const el = document.documentElement
      const max = el.scrollHeight - window.innerHeight
      setPct(max > 0 ? Math.round(Math.min(1, Math.max(0, window.scrollY / max)) * 100) : 0)
    }
    // 스크롤 한 번에 여러 번 불리지 않게 화면을 그릴 때 한 번만 계산해요
    let raf = 0
    const onScrollFrame = () => {
      if (!raf) raf = requestAnimationFrame(() => {
        raf = 0
        onScroll()
      })
    }
    onScroll()
    window.addEventListener('scroll', onScrollFrame, { passive: true })
    window.addEventListener('resize', onScrollFrame)
    return () => {
      window.removeEventListener('scroll', onScrollFrame)
      window.removeEventListener('resize', onScrollFrame)
      cancelAnimationFrame(raf)
    }
  }, [sections])

  // 본문 이미지를 누르면 크게 보기
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const t = e.target as HTMLElement
      if (t.tagName !== 'IMG' || !t.closest('.pg-article')) return
      const img = t as HTMLImageElement
      if (img.width < 100 || t.closest('a')) return
      setZoom(img.getAttribute('data-zoom-src') || img.src)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoom(null)
    }
    document.addEventListener('click', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('click', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  const next = nextPost

  // 홈 글 카드를 그대로 크게 펼친 모양이에요 (카드와 같은 본문 규칙을 써요)
  return (
    <>
      <MobilePostNav prev={prevPost} next={nextPost} />
      <div className="pp-progress" style={{ transform: `scaleX(${pct / 100})` }} aria-hidden="true" />
      <div className="pp">
        <Link href="/" className="pp-back">← 목록</Link>
        <div className="pp-meta">
          {label && (
            <>
              <i aria-hidden="true" />
              {label}
            </>
          )}
          {label && date && ' · '}
          {date && formatDate(date)}
        </div>
        <h1>{title}</h1>
        {description && <p className="pp-lede">{description}</p>}

        {coverImageUrl && (
          <button type="button" className="pg-cover pp-cover" aria-label="커버 이미지 크게 보기" onClick={() => setZoom(coverImageUrl)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={coverImageUrl} alt="" referrerPolicy="no-referrer" />
          </button>
        )}

        <FoldToggles />
        <article className="pg-article fs-body">
          {introHtml && <HtmlBody className="pg-intro pg-body" html={introHtml} />}

          {sections.map((s, i) => (
            <div key={s.id} id={s.id} className="pg-sec">
              <span className="num">({i + 1})</span>
              <Wavy text={s.title} />
              <HtmlBody className="pg-body" html={s.html} />
            </div>
          ))}

          {tags.length > 0 && (
            <div className="pg-tags">
              {tags.map((t) => (
                <span key={t}><b>#</b>{t}</span>
              ))}
            </div>
          )}
          <MobilePostEnd prev={prevPost} next={nextPost} />
        </article>

        <nav className="pp-nav" aria-label="글 이동">
          {prevPost ? <Link href={`/posts/${prevPost.slug}/`} className="pv">← 이전 글 · {prevPost.title}</Link> : <span />}
          <Link href="/" className="ls">목록</Link>
          {next ? <Link href={`/posts/${next.slug}/`} className="nx">다음 글 · {next.title} →</Link> : <span />}
        </nav>

        {children && <div className="pp-comments">{children}</div>}
      </div>

      {zoom && (
        <button type="button" className="pg-zoom" aria-label="닫기" onClick={() => setZoom(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={zoom} alt="" referrerPolicy="no-referrer" />
        </button>
      )}
    </>
  )
}
