/**
 * 글 본문을 큰 제목(제목1, 제목2) 기준으로 나눠
 * 번호가 붙은 줄(섹션)로 보여 주기 위한 도구
 */

import { NotionRenderer, type NotionBlock } from '@/services/notion/renderer'
import { generateId } from '@/lib/toc'

export type PostSection = {
  id: string
  title: string
  html: string
}

export type SplitPost = {
  introHtml: string
  sections: PostSection[]
}

function isSectionHeading(block: NotionBlock): boolean {
  if (block.type !== 'heading_1' && block.type !== 'heading_2') return false
  return !block[block.type]?.is_toggleable
}

export function splitPostIntoSections(blocks: NotionBlock[], fallbackHtml: string): SplitPost {
  if (!Array.isArray(blocks) || !blocks.some(isSectionHeading)) {
    return { introHtml: fallbackHtml, sections: [] }
  }

  const renderer = NotionRenderer.getInstance()
  const intro: NotionBlock[] = []
  const groups: { title: string; blocks: NotionBlock[] }[] = []

  for (const block of blocks) {
    if (isSectionHeading(block)) {
      const title = (block[block.type]?.rich_text || []).map((t: { plain_text?: string }) => t.plain_text || '').join('')
      groups.push({ title, blocks: [] })
    } else if (groups.length > 0) {
      groups[groups.length - 1].blocks.push(block)
    } else {
      intro.push(block)
    }
  }

  const used = new Set<string>()
  const sections = groups.map((g, i) => {
    let id = generateId(g.title)
    if (!id || id === '-') id = `section-${i + 1}`
    let unique = id
    for (let n = 1; used.has(unique); n++) unique = `${id}-${n}`
    used.add(unique)
    return { id: unique, title: g.title, html: renderer.renderBlocks(g.blocks) }
  })

  return { introHtml: renderer.renderBlocks(intro), sections }
}

export type Chapter = { title: string; html: string }

function isFold(block: NotionBlock): boolean {
  if (block.type === 'toggle') return true
  return /^heading_[123]$/.test(block.type) && !!block[block.type]?.is_toggleable
}

/**
 * 어바웃: 노션 토글(접는 제목 포함)마다 한 장.
 * 토글이 없으면 큰 제목(제목1, 제목2)으로 나눠요.
 * 토글 앞의 안내 글("눌러서 펼쳐 보세요")은 빼고, 토글 뒤에 남은 글은 마지막 장 끝에 붙여요.
 */
export function splitAboutIntoChapters(blocks: NotionBlock[], title: string, fallbackHtml: string): Chapter[] {
  const renderer = NotionRenderer.getInstance()
  if (Array.isArray(blocks) && blocks.some(isFold)) {
    const chapters: { title: string; blocks: NotionBlock[] }[] = []
    for (const block of blocks) {
      if (isFold(block)) {
        const data = block[block.type] || {}
        const t = (data.rich_text || []).map((r: { plain_text?: string }) => r.plain_text || '').join('').trim()
        chapters.push({ title: t, blocks: Array.isArray(data.children) ? data.children : [] })
      } else if (chapters.length > 0) {
        chapters[chapters.length - 1].blocks.push(block)
      }
    }
    return chapters.map((c) => ({ title: c.title, html: renderer.renderBlocks(c.blocks) }))
  }
  const split = splitPostIntoSections(blocks, fallbackHtml)
  return [
    ...(split.introHtml.trim() ? [{ title, html: split.introHtml }] : []),
    ...split.sections.map((s) => ({ title: s.title, html: s.html })),
  ]
}
