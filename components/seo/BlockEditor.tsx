'use client';

import React, { useState, useEffect } from 'react';

export interface EditorBlock {
  id: string;
  type: 'heading' | 'paragraph' | 'image' | 'list' | 'quote' | 'faq' | 'button' | 'html';
  data: Record<string, any>;
}

interface BlockEditorProps {
  initialHtml: string;
  initialJson?: string | null;
  onChange: (html: string, json: EditorBlock[]) => void;
}

function uid() {
  return 'b_' + Math.random().toString(36).substr(2, 9);
}

// Convert HTML string to Block Array (Initial parser for legacy articles)
export function parseHtmlToBlocks(html: string = ''): EditorBlock[] {
  if (!html.trim()) {
    return [
      { id: uid(), type: 'heading', data: { level: 2, text: 'Introduction & Industrial Overview' } },
      { id: uid(), type: 'paragraph', data: { text: 'Write a comprehensive introduction establishing the topic, technical challenges, and industry standards...' } },
    ];
  }

  const blocks: EditorBlock[] = [];
  // Quick DOM/Regex extraction
  const parts = html.split(/(<\/(?:p|h[1-6]|ul|ol|blockquote|div)>)/i);
  let buffer = '';

  for (let i = 0; i < parts.length; i++) {
    buffer += parts[i];
    if (i % 2 === 1 || i === parts.length - 1) {
      const chunk = buffer.trim();
      buffer = '';
      if (!chunk) continue;

      const hMatch = chunk.match(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/i);
      if (hMatch) {
        blocks.push({
          id: uid(),
          type: 'heading',
          data: { level: parseInt(hMatch[1], 10), text: hMatch[2].replace(/<[^>]+>/g, '').trim() },
        });
        continue;
      }

      const imgMatch = chunk.match(/<img[^>]+src=["']([^"']+)["'][^>]*>/i);
      if (imgMatch) {
        const altMatch = chunk.match(/alt=["']([^"']*)["']/i);
        blocks.push({
          id: uid(),
          type: 'image',
          data: {
            url: imgMatch[1],
            alt: altMatch ? altMatch[1] : '',
            caption: '',
          },
        });
        continue;
      }

      const qMatch = chunk.match(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/i);
      if (qMatch) {
        blocks.push({
          id: uid(),
          type: 'quote',
          data: { text: qMatch[1].replace(/<[^>]+>/g, '').trim(), author: '' },
        });
        continue;
      }

      const listMatch = chunk.match(/<(ul|ol)[^>]*>([\s\S]*?)<\/\1>/i);
      if (listMatch) {
        const items = listMatch[2]
          .match(/<li[^>]*>([\s\S]*?)<\/li>/gi)
          ?.map((li) => li.replace(/<[^>]+>/g, '').trim()) || [];
        blocks.push({
          id: uid(),
          type: 'list',
          data: { style: listMatch[1].toLowerCase() === 'ol' ? 'ordered' : 'unordered', items: items.length > 0 ? items : ['Item 1', 'Item 2'] },
        });
        continue;
      }

      const pMatch = chunk.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
      if (pMatch) {
        const text = pMatch[1].replace(/<[^>]+>/g, '').trim();
        if (text) {
          blocks.push({
            id: uid(),
            type: 'paragraph',
            data: { text },
          });
          continue;
        }
      }

      // Fallback HTML chunk
      if (chunk.replace(/<[^>]+>/g, '').trim()) {
        blocks.push({
          id: uid(),
          type: 'paragraph',
          data: { text: chunk.replace(/<[^>]+>/g, '').trim() },
        });
      }
    }
  }

  return blocks.length > 0 ? blocks : [
    { id: uid(), type: 'paragraph', data: { text: html.replace(/<[^>]+>/g, '').trim() } }
  ];
}

// Convert Block Array to HTML string
export function serializeBlocksToHtml(blocks: EditorBlock[]): string {
  return blocks
    .map((b) => {
      switch (b.type) {
        case 'heading': {
          const lvl = b.data.level || 2;
          return `<h${lvl}>${b.data.text || ''}</h${lvl}>`;
        }
        case 'paragraph': {
          return `<p>${b.data.text || ''}</p>`;
        }
        case 'image': {
          if (!b.data.url) return '';
          const captionHtml = b.data.caption ? `<figcaption style="text-align:center;font-size:0.85rem;color:#6B7280;margin-top:0.35rem;">${b.data.caption}</figcaption>` : '';
          return `<figure style="margin:1.5rem 0;"><img src="${b.data.url}" alt="${b.data.alt || ''}" style="width:100%;height:auto;border-radius:8px;" />${captionHtml}</figure>`;
        }
        case 'list': {
          const tag = b.data.style === 'ordered' ? 'ol' : 'ul';
          const items = (b.data.items || []).map((it: string) => `  <li>${it}</li>`).join('\n');
          return `<${tag}>\n${items}\n</${tag}>`;
        }
        case 'quote': {
          const authorHtml = b.data.author ? `<footer style="margin-top:0.5rem;font-weight:600;font-size:0.9rem;">— ${b.data.author}</footer>` : '';
          return `<blockquote style="border-left:4px solid #01358b;padding:0.75rem 1.25rem;margin:1.5rem 0;background-color:#F8FAFC;border-radius:0 8px 8px 0;"><p style="margin:0;font-style:italic;">"${b.data.text || ''}"</p>${authorHtml}</blockquote>`;
        }
        case 'faq': {
          return `<div class="faq-accordion-item" style="border:1px solid #E2E8F0;border-radius:8px;padding:1rem;margin-bottom:0.75rem;"><h4 style="margin:0 0 0.5rem 0;color:#01358b;">${b.data.question || ''}</h4><p style="margin:0;color:#475569;">${b.data.answer || ''}</p></div>`;
        }
        case 'button': {
          return `<div style="margin:1.5rem 0;text-align:${b.data.align || 'left'};"><a href="${b.data.url || '#'}" style="display:inline-block;background-color:#01358b;color:#ffffff;padding:0.75rem 1.5rem;border-radius:6px;font-weight:700;text-decoration:none;">${b.data.text || 'Learn More'}</a></div>`;
        }
        case 'html': {
          return b.data.code || '';
        }
        default:
          return '';
      }
    })
    .filter(Boolean)
    .join('\n\n');
}

export default function BlockEditor({ initialHtml, initialJson, onChange }: BlockEditorProps) {
  const [mode, setMode] = useState<'blocks' | 'code'>('blocks');
  const [blocks, setBlocks] = useState<EditorBlock[]>(() => {
    if (initialJson) {
      try {
        const parsed = JSON.parse(initialJson);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return parseHtmlToBlocks(initialHtml);
  });
  const [rawHtml, setRawHtml] = useState<string>(initialHtml || '');

  // Synchronize on change
  const handleBlocksChange = (newBlocks: EditorBlock[]) => {
    setBlocks(newBlocks);
    const html = serializeBlocksToHtml(newBlocks);
    setRawHtml(html);
    onChange(html, newBlocks);
  };

  const handleRawHtmlChange = (newHtml: string) => {
    setRawHtml(newHtml);
    const parsed = parseHtmlToBlocks(newHtml);
    setBlocks(parsed);
    onChange(newHtml, parsed);
  };

  // Block management actions
  const addBlock = (type: EditorBlock['type'], insertIndex?: number) => {
    let initialData: Record<string, any> = {};
    switch (type) {
      case 'heading':
        initialData = { level: 2, text: 'New Section Heading' };
        break;
      case 'paragraph':
        initialData = { text: 'Add your paragraph content here...' };
        break;
      case 'image':
        initialData = { url: '/assets/images/blog/blog-1.jpg', alt: 'Technical illustration', caption: '' };
        break;
      case 'list':
        initialData = { style: 'unordered', items: ['Feature specification 1', 'Feature specification 2', 'Feature specification 3'] };
        break;
      case 'quote':
        initialData = { text: 'Key engineering quote or compliance testimonial', author: 'Chief Automation Architect' };
        break;
      case 'faq':
        initialData = { question: 'Frequently Asked Technical Question?', answer: 'Detailed technical explanation answering the customer inquiry...' };
        break;
      case 'button':
        initialData = { text: 'Download Technical BOQ & Datasheet', url: '/contact/', align: 'left' };
        break;
      case 'html':
        initialData = { code: '<div class="alert alert-info">Custom technical callout block</div>' };
        break;
    }

    const newBlock: EditorBlock = { id: uid(), type, data: initialData };
    const next = [...blocks];
    if (insertIndex !== undefined && insertIndex >= 0) {
      next.splice(insertIndex + 1, 0, newBlock);
    } else {
      next.push(newBlock);
    }
    handleBlocksChange(next);
  };

  const removeBlock = (id: string) => {
    const next = blocks.filter((b) => b.id !== id);
    handleBlocksChange(next);
  };

  const moveBlock = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= blocks.length) return;
    const next = [...blocks];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    handleBlocksChange(next);
  };

  const duplicateBlock = (block: EditorBlock, index: number) => {
    const copy: EditorBlock = {
      id: uid(),
      type: block.type,
      data: JSON.parse(JSON.stringify(block.data)),
    };
    const next = [...blocks];
    next.splice(index + 1, 0, copy);
    handleBlocksChange(next);
  };

  const updateBlockData = (id: string, patch: Record<string, any>) => {
    const next = blocks.map((b) => {
      if (b.id !== id) return b;
      return { ...b, data: { ...b.data, ...patch } };
    });
    handleBlocksChange(next);
  };

  return (
    <div style={{ border: '1px solid #E2E8F0', borderRadius: '10px', backgroundColor: '#FFFFFF', overflow: 'hidden' }}>
      {/* Editor Header & Mode Switcher */}
      <div style={{
        padding: '0.65rem 1rem',
        backgroundColor: '#F8FAFC',
        borderBottom: '1px solid #E2E8F0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '0.5rem',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155' }}>
            Article Content Editor:
          </span>
          <div style={{ display: 'inline-flex', backgroundColor: '#E2E8F0', padding: 2, borderRadius: 6 }}>
            <button
              type="button"
              onClick={() => setMode('blocks')}
              style={{
                border: 'none',
                padding: '0.25rem 0.65rem',
                borderRadius: 4,
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer',
                backgroundColor: mode === 'blocks' ? '#FFFFFF' : 'transparent',
                color: mode === 'blocks' ? '#01358b' : '#64748B',
                boxShadow: mode === 'blocks' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              }}
            >
              Visual Block Builder ({blocks.length} blocks)
            </button>
            <button
              type="button"
              onClick={() => setMode('code')}
              style={{
                border: 'none',
                padding: '0.25rem 0.65rem',
                borderRadius: 4,
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer',
                backgroundColor: mode === 'code' ? '#FFFFFF' : 'transparent',
                color: mode === 'code' ? '#01358b' : '#64748B',
                boxShadow: mode === 'code' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              }}
            >
              Code / HTML Mode
            </button>
          </div>
        </div>

        {mode === 'blocks' && (
          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.75rem', color: '#64748B', alignSelf: 'center', marginRight: '0.25rem' }}>Add:</span>
            <button type="button" onClick={() => addBlock('heading')} style={actionBtnStyle}>+ Heading</button>
            <button type="button" onClick={() => addBlock('paragraph')} style={actionBtnStyle}>+ Paragraph</button>
            <button type="button" onClick={() => addBlock('image')} style={actionBtnStyle}>+ Image</button>
            <button type="button" onClick={() => addBlock('list')} style={actionBtnStyle}>+ List</button>
            <button type="button" onClick={() => addBlock('quote')} style={actionBtnStyle}>+ Callout</button>
            <button type="button" onClick={() => addBlock('faq')} style={actionBtnStyle}>+ FAQ</button>
            <button type="button" onClick={() => addBlock('button')} style={actionBtnStyle}>+ CTA Button</button>
            <button type="button" onClick={() => addBlock('html')} style={actionBtnStyle}>+ HTML</button>
          </div>
        )}
      </div>

      {/* Editor Body */}
      {mode === 'code' ? (
        <div style={{ padding: '1rem' }}>
          <textarea
            rows={14}
            value={rawHtml}
            onChange={(e) => handleRawHtmlChange(e.target.value)}
            className="admin-textarea"
            style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}
            placeholder="Write standard HTML markup here..."
          />
          <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '0.4rem' }}>
            Switched to direct HTML editing. Changes are automatically parsed into visual blocks.
          </div>
        </div>
      ) : (
        <div style={{ padding: '1.25rem', backgroundColor: '#F8FAFC', minHeight: '320px' }}>
          {blocks.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: '#94A3B8' }}>
              <p>No content blocks yet. Click any button above to add a block.</p>
              <button
                type="button"
                onClick={() => addBlock('paragraph')}
                className="admin-btn admin-btn-primary admin-btn-sm"
              >
                + Add First Paragraph Block
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {blocks.map((block, idx) => (
                <div
                  key={block.id}
                  style={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #CBD5E1',
                    borderRadius: '8px',
                    padding: '1rem',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                  }}
                >
                  {/* Block Toolbar */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '0.75rem',
                    paddingBottom: '0.5rem',
                    borderBottom: '1px solid #F1F5F9',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{
                        backgroundColor: '#EFF6FF',
                        color: '#01358b',
                        fontSize: '0.7rem',
                        fontWeight: 800,
                        textTransform: 'uppercase',
                        padding: '0.15rem 0.45rem',
                        borderRadius: '4px',
                        letterSpacing: '0.05em',
                      }}>
                        #{idx + 1} {block.type}
                      </span>
                      {block.type === 'heading' && (
                        <select
                          value={block.data.level || 2}
                          onChange={(e) => updateBlockData(block.id, { level: Number(e.target.value) })}
                          style={{ fontSize: '0.75rem', padding: '0.15rem 0.35rem', borderRadius: 4, border: '1px solid #CBD5E1' }}
                        >
                          <option value={2}>Heading 2 (H2)</option>
                          <option value={3}>Heading 3 (H3)</option>
                          <option value={4}>Heading 4 (H4)</option>
                        </select>
                      )}
                      {block.type === 'list' && (
                        <select
                          value={block.data.style || 'unordered'}
                          onChange={(e) => updateBlockData(block.id, { style: e.target.value })}
                          style={{ fontSize: '0.75rem', padding: '0.15rem 0.35rem', borderRadius: 4, border: '1px solid #CBD5E1' }}
                        >
                          <option value="unordered">Bullet List (UL)</option>
                          <option value="ordered">Numbered List (OL)</option>
                        </select>
                      )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <button
                        type="button"
                        onClick={() => moveBlock(idx, 'up')}
                        disabled={idx === 0}
                        title="Move Up"
                        style={toolIconBtnStyle}
                      >
                        ▲
                      </button>
                      <button
                        type="button"
                        onClick={() => moveBlock(idx, 'down')}
                        disabled={idx === blocks.length - 1}
                        title="Move Down"
                        style={toolIconBtnStyle}
                      >
                        ▼
                      </button>
                      <button
                        type="button"
                        onClick={() => duplicateBlock(block, idx)}
                        title="Duplicate"
                        style={toolIconBtnStyle}
                      >
                        ❐
                      </button>
                      <button
                        type="button"
                        onClick={() => removeBlock(block.id)}
                        title="Delete Block"
                        style={{ ...toolIconBtnStyle, color: '#DC2626' }}
                      >
                        ✕
                      </button>
                    </div>
                  </div>

                  {/* Block Content Inputs */}
                  {block.type === 'heading' && (
                    <input
                      type="text"
                      value={block.data.text || ''}
                      onChange={(e) => updateBlockData(block.id, { text: e.target.value })}
                      className="admin-input"
                      placeholder="Heading text..."
                      style={{ fontWeight: 700, fontSize: '1.05rem' }}
                    />
                  )}

                  {block.type === 'paragraph' && (
                    <textarea
                      rows={3}
                      value={block.data.text || ''}
                      onChange={(e) => updateBlockData(block.id, { text: e.target.value })}
                      className="admin-textarea"
                      placeholder="Write paragraph content..."
                      style={{ fontSize: '0.9rem', lineHeight: 1.6 }}
                    />
                  )}

                  {block.type === 'image' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '0.5rem' }}>
                        <div>
                          <label style={{ fontSize: '0.72rem', fontWeight: 600, color: '#64748B' }}>Image URL / Path</label>
                          <input
                            type="text"
                            value={block.data.url || ''}
                            onChange={(e) => updateBlockData(block.id, { url: e.target.value })}
                            className="admin-input"
                            placeholder="/assets/images/blog/..."
                          />
                        </div>
                        <div>
                          <label style={{ fontSize: '0.72rem', fontWeight: 600, color: '#64748B' }}>Image ALT Text (SEO)</label>
                          <input
                            type="text"
                            value={block.data.alt || ''}
                            onChange={(e) => updateBlockData(block.id, { alt: e.target.value })}
                            className="admin-input"
                            placeholder="Descriptive image ALT..."
                          />
                        </div>
                      </div>
                      <div>
                        <label style={{ fontSize: '0.72rem', fontWeight: 600, color: '#64748B' }}>Optional Caption</label>
                        <input
                          type="text"
                          value={block.data.caption || ''}
                          onChange={(e) => updateBlockData(block.id, { caption: e.target.value })}
                          className="admin-input"
                          placeholder="Caption text displayed under image..."
                        />
                      </div>
                    </div>
                  )}

                  {block.type === 'list' && (
                    <div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', marginBottom: '0.5rem' }}>
                        {(block.data.items || []).map((item: string, itemIdx: number) => (
                          <div key={itemIdx} style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                            <span style={{ fontSize: '0.75rem', color: '#94A3B8', width: 20 }}>
                              {block.data.style === 'ordered' ? `${itemIdx + 1}.` : '•'}
                            </span>
                            <input
                              type="text"
                              value={item}
                              onChange={(e) => {
                                const newItems = [...(block.data.items || [])];
                                newItems[itemIdx] = e.target.value;
                                updateBlockData(block.id, { items: newItems });
                              }}
                              className="admin-input"
                              placeholder={`List item ${itemIdx + 1}...`}
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const newItems = (block.data.items || []).filter((_: any, i: number) => i !== itemIdx);
                                updateBlockData(block.id, { items: newItems });
                              }}
                              style={toolIconBtnStyle}
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const newItems = [...(block.data.items || []), 'New list item'];
                          updateBlockData(block.id, { items: newItems });
                        }}
                        style={actionBtnStyle}
                      >
                        + Add List Item
                      </button>
                    </div>
                  )}

                  {block.type === 'quote' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <textarea
                        rows={2}
                        value={block.data.text || ''}
                        onChange={(e) => updateBlockData(block.id, { text: e.target.value })}
                        className="admin-textarea"
                        placeholder="Quote or technical callout text..."
                      />
                      <input
                        type="text"
                        value={block.data.author || ''}
                        onChange={(e) => updateBlockData(block.id, { author: e.target.value })}
                        className="admin-input"
                        placeholder="Author / Citation (e.g. ISO 9001:2015 Audit Report)..."
                      />
                    </div>
                  )}

                  {block.type === 'faq' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <input
                        type="text"
                        value={block.data.question || ''}
                        onChange={(e) => updateBlockData(block.id, { question: e.target.value })}
                        className="admin-input"
                        placeholder="FAQ Question: e.g. How does the automated wash sensor trigger?"
                        style={{ fontWeight: 700 }}
                      />
                      <textarea
                        rows={2}
                        value={block.data.answer || ''}
                        onChange={(e) => updateBlockData(block.id, { answer: e.target.value })}
                        className="admin-textarea"
                        placeholder="FAQ Answer: Detailed technical response..."
                      />
                    </div>
                  )}

                  {block.type === 'button' && (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                      <input
                        type="text"
                        value={block.data.text || ''}
                        onChange={(e) => updateBlockData(block.id, { text: e.target.value })}
                        className="admin-input"
                        placeholder="Button Label (e.g. Download Datasheet)..."
                      />
                      <input
                        type="text"
                        value={block.data.url || ''}
                        onChange={(e) => updateBlockData(block.id, { url: e.target.value })}
                        className="admin-input"
                        placeholder="Destination URL (e.g. /contact/)..."
                      />
                    </div>
                  )}

                  {block.type === 'html' && (
                    <textarea
                      rows={3}
                      value={block.data.code || ''}
                      onChange={(e) => updateBlockData(block.id, { code: e.target.value })}
                      className="admin-textarea"
                      placeholder="<div>Raw HTML, iframe, or custom markup</div>"
                      style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const actionBtnStyle: React.CSSProperties = {
  background: '#FFFFFF',
  border: '1px solid #CBD5E1',
  color: '#01358b',
  fontSize: '0.72rem',
  fontWeight: 700,
  padding: '0.2rem 0.5rem',
  borderRadius: '4px',
  cursor: 'pointer',
};

const toolIconBtnStyle: React.CSSProperties = {
  background: 'none',
  border: '1px solid #E2E8F0',
  borderRadius: '4px',
  cursor: 'pointer',
  padding: '0.15rem 0.35rem',
  fontSize: '0.72rem',
  color: '#64748B',
};
