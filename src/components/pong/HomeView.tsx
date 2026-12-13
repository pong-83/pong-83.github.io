'use client'

import { useEffect, useMemo, useState } from 'react'
import type { PostListItem, SiteSettings } from '@/services/notion/types'
import { ABOUT_EVENT, NOW_PHRASES, TITLE_SUFFIX } from '@/config/pong'
import { FirstScreen, type FsLink } from './firstscreen/FirstScreen'
import './firstscreen/firstscreen.css'

const SOCIAL_LABELS: [keyof SiteSettings['socialLinks'], string][] = [
  ['instagram', 'Instagram'],
  ['github', 'GitHub'],
  ['youtube', 'YouTube'],
  ['twitter', 'X'],
  ['threads', 'Threads'],
  ['linkedin', 'LinkedIn'],
  ['blog', 'Blog'],
  ['notion', 'Notion'],
  ['facebook', 'Facebook'],
  ['tiktok', 'TikTok'],
  ['kakao', 'Kakao'],
  ['kakaoChannel', 'Kakao Channel'],
  ['telegram', 'Telegram'],
  ['line', 'LINE'],
]

/** 한 글자씩 썼다 지우는 타자 효과 */
function useTypewriter(phrases: string[]): string {
  const [step, setStep] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setStep((s) => s + 1), 90)
    return () => clearInterval(t)
  }, [])
  if (phrases.length === 0) return ''
  const cycles = phrases.map((p) => p.length * 2 + 26)
  const total = cycles.reduce((a, b) => a + b, 0)
  let s = step % total
  let i = 0
  while (s >= cycles[i]) {
    s -= cycles[i]
    i++
  }
  const L = phrases[i].length
  const shown = s < L ? s + 1 : s < L + 22 ? L : s < L * 2 + 22 ? L * 2 + 22 - s - 1 : 0
  return phrases[i].slice(0, Math.max(0, shown))
}

interface HomeViewProps {
  posts: PostListItem[]
  settings: SiteSettings
}

export function HomeView({ posts, settings }: HomeViewProps) {
  const name = settings.name || 'pong'
  // 홈 큰 제목: 노션 HomeTitle이 있으면 그걸 쓰고 마지막 낱말은 가늘게 (pong journal)
  const heading = ((): [string, string] => {
    const t = settings.homeTitle?.trim()
    if (!t) return [name, TITLE_SUFFIX]
    const i = t.lastIndexOf(' ')
    return i > 0 ? [t.slice(0, i), t.slice(i + 1)] : [t, '']
  })()
  const nowPhrases = settings.nowPhrases?.length ? settings.nowPhrases : NOW_PHRASES
  const typed = useTypewriter(nowPhrases)

  // 노션 Label 값으로 탭을 만듦 (글이 많은 라벨이 앞)
  const folders = useMemo(() => {
    const counts = new Map<string, number>()
    posts.forEach((p) => {
      if (p.label) counts.set(p.label, (counts.get(p.label) || 0) + 1)
    })
    const labels = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([l]) => l)
    return [{ id: 'all', label: 'All' }, ...labels.map((l) => ({ id: l, label: l }))]
  }, [posts])
  const [filter, setFilter] = useState('all')

  // 헤더의 ABOUT을 누르면 소개로 가요
  useEffect(() => {
    const goAbout = () => {
      if (window.location.hash === '#about') document.getElementById('about')?.scrollIntoView({ block: 'start' })
    }
    const raf = window.requestAnimationFrame(goAbout)
    window.addEventListener('hashchange', goAbout)
    window.addEventListener(ABOUT_EVENT, goAbout)
    return () => {
      window.cancelAnimationFrame(raf)
      window.removeEventListener('hashchange', goAbout)
      window.removeEventListener(ABOUT_EVENT, goAbout)
    }
  }, [])

  const email = settings.socialLinks?.email
  const links: FsLink[] = [
    ...(email ? [{ key: 'email', label: email.replace(/^mailto:/, ''), href: email.startsWith('mailto:') ? email : `mailto:${email}` }] : []),
    ...SOCIAL_LABELS.filter(([k]) => settings.socialLinks?.[k]).map(([k, label]) => ({ key: String(k), label, href: settings.socialLinks[k] as string })),
  ]

  return (
    <FirstScreen
      posts={posts}
      heading={heading}
      sub={settings.jobTitle}
      bio={settings.bio}
      links={links}
      now={typed}
      folders={folders}
      filter={filter}
      onFilter={setFilter}
    />
  )
}
