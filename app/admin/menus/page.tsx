'use client';

import React, { useEffect, useState } from 'react';
import { adminFetch } from '@/lib/adminApi';

interface MenuItem {
  id?: string;
  tempId: string;
  parentId?: string | null;
  label: string;
  url: string;
  itemType: string;
  target: string;
  icon?: string;
  isMegaMenu?: boolean;
  orderIndex: number;
}

interface Menu {
  id: string;
  name: string;
  slug: string;
  location: string;
  isSystem?: boolean;
  items: any[];
}

export default function AdminMenusPage() {
  const [menus, setMenus] = useState<Menu[]>([]);
  const [selectedMenuId, setSelectedMenuId] = useState<string>('');
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [menuName, setMenuName] = useState('');
  const [menuLocation, setMenuLocation] = useState('');
  const [brokenIds, setBrokenIds] = useState<string[]>([]);
  const [brokenWarnings, setBrokenWarnings] = useState<string[]>([]);
  const [linkTargets, setLinkTargets] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Create new menu form
  const [showNewMenuForm, setShowNewMenuForm] = useState(false);
  const [newMenuName, setNewMenuName] = useState('');
  const [newMenuLocation, setNewMenuLocation] = useState('mobile_navigation');

  // Add item state
  const [addType, setAddType] = useState('page');
  const [selectedTargetUrl, setSelectedTargetUrl] = useState('');
  const [newItemLabel, setNewItemLabel] = useState('');
  const [newItemUrl, setNewItemUrl] = useState('/');
  const [newItemTarget, setNewItemTarget] = useState('_self');
  const [newItemIcon, setNewItemIcon] = useState('');
  const [newItemMega, setNewItemMega] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const fetchMenus = async (selectId?: string) => {
    try {
      setLoading(true);
      const res = await adminFetch('/api/menus/?catalog=1');
      if (res.ok) {
        const data = await res.json();
        const loadedMenus = data.menus || [];
        setMenus(loadedMenus);
        setBrokenIds(data.brokenItemIds || []);
        setLinkTargets(data.linkTargets || {});
        const target =
          loadedMenus.find((m: Menu) => m.id === (selectId || selectedMenuId)) || loadedMenus[0];
        if (target) selectMenu(target);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMenus();
  }, []);

  const selectMenu = (m: Menu) => {
    setSelectedMenuId(m.id);
    setMenuName(m.name || '');
    setMenuLocation(m.location || m.slug || '');
    const normalized: MenuItem[] = (m.items || []).map((it: any, idx: number) => ({
      id: it.id,
      tempId: it.id || `tmp_${idx}_${Date.now()}`,
      parentId: it.parentId || null,
      label: it.label || it.title || '',
      url: it.url || '/',
      itemType: it.itemType || 'custom',
      target: it.target || '_self',
      icon: it.icon || '',
      isMegaMenu: Boolean(it.isMegaMenu),
      orderIndex: it.orderIndex ?? idx,
    }));
    setMenuItems(normalized);
  };

  const getChoicesForType = (): { label: string; url: string }[] => {
    if (addType === 'page') return linkTargets.pages || [];
    if (addType === 'product_category') return linkTargets.productCategories || [];
    if (addType === 'product') return linkTargets.products || [];
    if (addType === 'blog_category') return linkTargets.blogCategories || [];
    if (addType === 'event') return linkTargets.events || [];
    return [];
  };

  const handleTargetPick = (url: string) => {
    setSelectedTargetUrl(url);
    const match = getChoicesForType().find((c) => c.url === url);
    if (match) {
      setNewItemUrl(match.url);
      if (!newItemLabel) setNewItemLabel(match.label);
    }
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemLabel.trim() || !newItemUrl.trim()) return;

    const item: MenuItem = {
      tempId: `tmp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      parentId: null,
      label: newItemLabel.trim(),
      url: newItemUrl.trim(),
      itemType: addType,
      target: newItemTarget,
      icon: newItemIcon.trim(),
      isMegaMenu: newItemMega,
      orderIndex: menuItems.length,
    };

    setMenuItems((prev) => [...prev, item]);
    setNewItemLabel('');
    setNewItemUrl('/');
    setNewItemIcon('');
    setSelectedTargetUrl('');
    setNewItemMega(false);
  };

  const handleDropReorder = (dropIndex: number) => {
    if (dragIndex === null || dragIndex === dropIndex) return;
    const next = [...menuItems];
    const [moved] = next.splice(dragIndex, 1);
    next.splice(dropIndex, 0, moved);
    setMenuItems(next.map((it, idx) => ({ ...it, orderIndex: idx })));
    setDragIndex(null);
  };

  const toggleIndent = (index: number) => {
    const item = menuItems[index];
    if (item.parentId) {
      // Outdent to top-level
      setMenuItems((prev) => prev.map((it, i) => (i === index ? { ...it, parentId: null } : it)));
    } else if (index > 0) {
      // Nest under closest preceding top-level parent
      let parentItem = menuItems[index - 1];
      for (let k = index - 1; k >= 0; k--) {
        if (!menuItems[k].parentId) {
          parentItem = menuItems[k];
          break;
        }
      }
      const pKey = parentItem.id || parentItem.tempId;
      setMenuItems((prev) => prev.map((it, i) => (i === index ? { ...it, parentId: pKey } : it)));
    }
  };

  const handleSaveMenu = async () => {
    if (!selectedMenuId) return;
    setSaving(true);
    setFeedback(null);
    setBrokenWarnings([]);

    try {
      const res = await adminFetch('/api/menus/', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selectedMenuId,
          menuId: selectedMenuId,
          name: menuName,
          location: menuLocation,
          items: menuItems,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setFeedback({ type: 'success', text: data.message || 'Menu saved and published live!' });
        if (Array.isArray(data.brokenWarnings) && data.brokenWarnings.length > 0) {
          setBrokenWarnings(data.brokenWarnings);
        }
        await fetchMenus(selectedMenuId);
      } else {
        setFeedback({ type: 'error', text: data.error || 'Failed to save menu.' });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCreateMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMenuName.trim()) return;
    const slug = newMenuName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_');
    const res = await adminFetch('/api/menus/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newMenuName.trim(), slug, location: newMenuLocation }),
    });
    const d = await res.json();
    if (res.ok && d.menu) {
      setShowNewMenuForm(false);
      setNewMenuName('');
      setFeedback({ type: 'success', text: `Created menu "${d.menu.name}".` });
      await fetchMenus(d.menu.id);
    } else {
      setFeedback({ type: 'error', text: d.error || 'Failed to create menu.' });
    }
  };

  const topLevelPreview = menuItems.filter((it) => !it.parentId);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
            Navigation Menu &amp; Site Structure Builder
          </h2>
          <p style={{ fontSize: '0.82rem', color: '#64748B', margin: '2px 0 0 0' }}>
            Drag-and-drop reorder links, nest dropdown sub-items, attach mega menus, and validate internal links
          </p>
        </div>
        <button onClick={() => setShowNewMenuForm((v) => !v)} className="admin-btn admin-btn-secondary admin-btn-sm">
          + New Navigation Menu
        </button>
      </div>

      {showNewMenuForm && (
        <form onSubmit={handleCreateMenu} className="admin-card" style={{ padding: '1rem', marginBottom: '1.25rem', display: 'flex', gap: '0.75rem', alignItems: 'end', flexWrap: 'wrap' }}>
          <div>
            <label className="admin-label">Menu Name</label>
            <input type="text" required value={newMenuName} onChange={(e) => setNewMenuName(e.target.value)} placeholder="e.g. Mobile Navigation" className="admin-input" />
          </div>
          <div>
            <label className="admin-label">Menu Location</label>
            <select value={newMenuLocation} onChange={(e) => setNewMenuLocation(e.target.value)} className="admin-select">
              <option value="primary_header">Main Header Navigation</option>
              <option value="footer_quick_links">Footer Quick Links</option>
              <option value="mobile_navigation">Mobile Navigation</option>
              <option value="secondary_navigation">Secondary Navigation</option>
              <option value="product_navigation">Product Navigation</option>
            </select>
          </div>
          <button type="submit" className="admin-btn admin-btn-primary">Create Menu</button>
        </form>
      )}

      {/* Selector Bar */}
      <div className="admin-card" style={{ padding: '0.9rem 1.25rem', marginBottom: '1.25rem', display: 'flex', flexWrap: 'wrap', gap: '0.85rem', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <select
            value={selectedMenuId}
            onChange={(e) => {
              const m = menus.find((x) => x.id === e.target.value);
              if (m) selectMenu(m);
            }}
            className="admin-select"
            style={{ width: 'auto', fontWeight: 700 }}
          >
            {menus.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.location})
              </option>
            ))}
          </select>

          <input
            type="text"
            value={menuName}
            onChange={(e) => setMenuName(e.target.value)}
            placeholder="Menu Title"
            className="admin-input"
            style={{ width: '210px' }}
          />
        </div>

        <button onClick={handleSaveMenu} disabled={saving} className="admin-btn admin-btn-primary">
          {saving ? 'Publishing Menu...' : 'Publish Menu Changes'}
        </button>
      </div>

      {feedback && (
        <div
          style={{
            padding: '0.75rem 1rem',
            borderRadius: 8,
            marginBottom: '1rem',
            fontSize: '0.84rem',
            fontWeight: 600,
            backgroundColor: feedback.type === 'success' ? '#DCFCE7' : '#FEE2E2',
            color: feedback.type === 'success' ? '#166534' : '#991B1B',
          }}
        >
          {feedback.text}
        </div>
      )}

      {brokenWarnings.length > 0 && (
        <div style={{ padding: '0.75rem 1rem', borderRadius: 8, marginBottom: '1rem', backgroundColor: '#FEF3C7', border: '1px solid #FDE68A', color: '#92400E', fontSize: '0.82rem' }}>
          <strong>Internal Link Validator Warning:</strong> Could not verify active routes for: {brokenWarnings.join(', ')}
        </div>
      )}

      {/* Live Preview Strip */}
      <div className="admin-card" style={{ padding: '0.75rem 1rem', marginBottom: '1.25rem', backgroundColor: '#0F172A', color: '#F8FAFC' }}>
        <div style={{ fontSize: '0.7rem', color: '#94A3B8', textTransform: 'uppercase', marginBottom: '0.45rem', fontWeight: 700 }}>
          Live Structure Preview ({menuLocation})
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.15rem', alignItems: 'center', fontSize: '0.84rem', fontWeight: 600 }}>
          {topLevelPreview.length === 0 ? (
            <span style={{ color: '#64748B' }}>Empty menu — add links below.</span>
          ) : (
            topLevelPreview.map((it) => {
              const children = menuItems.filter((c) => c.parentId && (c.parentId === it.id || c.parentId === it.tempId));
              return (
                <div key={it.tempId} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span>{it.icon ? `${it.icon} ` : ''}{it.label}</span>
                  {children.length > 0 && <span style={{ fontSize: '0.7rem', color: '#38BDF8' }}>({children.length}▼)</span>}
                  {it.isMegaMenu && <span style={{ fontSize: '0.65rem', backgroundColor: '#1D4ED8', padding: '1px 5px', borderRadius: 4 }}>MEGA</span>}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* 2-Column Editor */}
      <div style={{ display: 'grid', gridTemplateColumns: '340px 1fr', gap: '1.25rem', alignItems: 'start' }}>
        {/* Left: Add Menu Item */}
        <form onSubmit={handleAddItem} className="admin-card" style={{ padding: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
          <h3 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 800 }}>+ Add Navigation Item</h3>

          <div>
            <label className="admin-label">Link Source Type</label>
            <select
              value={addType}
              onChange={(e) => {
                setAddType(e.target.value);
                setSelectedTargetUrl('');
              }}
              className="admin-select"
            >
              <option value="page">Internal Page</option>
              <option value="product_category">Product Category</option>
              <option value="product">Product</option>
              <option value="blog_category">Blog Category</option>
              <option value="event">Event</option>
              <option value="external">External URL</option>
              <option value="custom">Custom Path</option>
            </select>
          </div>

          {getChoicesForType().length > 0 && (
            <div>
              <label className="admin-label">Select Existing Item</label>
              <select
                value={selectedTargetUrl}
                onChange={(e) => handleTargetPick(e.target.value)}
                className="admin-select"
              >
                <option value="">-- Choose from website --</option>
                {getChoicesForType().map((c, idx) => (
                  <option key={idx} value={c.url}>
                    {c.label} ({c.url})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="admin-label">Label *</label>
            <input type="text" required value={newItemLabel} onChange={(e) => setNewItemLabel(e.target.value)} placeholder="Menu label" className="admin-input" />
          </div>
          <div>
            <label className="admin-label">Destination URL *</label>
            <input type="text" required value={newItemUrl} onChange={(e) => setNewItemUrl(e.target.value)} placeholder="/path/ or https://..." className="admin-input" />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
            <div>
              <label className="admin-label">Target</label>
              <select value={newItemTarget} onChange={(e) => setNewItemTarget(e.target.value)} className="admin-select">
                <option value="_self">Same Tab</option>
                <option value="_blank">New Tab</option>
              </select>
            </div>
            <div>
              <label className="admin-label">Icon (optional)</label>
              <input type="text" value={newItemIcon} onChange={(e) => setNewItemIcon(e.target.value)} placeholder="e.g. 🛡️" className="admin-input" />
            </div>
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', fontWeight: 600 }}>
            <input type="checkbox" checked={newItemMega} onChange={(e) => setNewItemMega(e.target.checked)} />
            Enable Mega Menu Dropdown
          </label>
          <button type="submit" className="admin-btn admin-btn-primary">Add to Menu</button>
        </form>

        {/* Right: Drag & Drop Nested Tree */}
        <div className="admin-card" style={{ padding: '1.15rem' }}>
          <h3 style={{ margin: '0 0 0.85rem 0', fontSize: '0.96rem', fontWeight: 800 }}>
            Menu Structure ({menuItems.length} items) — Drag rows to reorder
          </h3>

          {loading ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#64748B' }}>Loading menus...</div>
          ) : menuItems.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#94A3B8' }}>
              No items in this menu yet. Add an item on the left.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              {menuItems.map((item, idx) => {
                const isChild = Boolean(item.parentId);
                const isBroken = item.id ? brokenIds.includes(item.id) : false;
                return (
                  <div
                    key={item.tempId}
                    draggable
                    onDragStart={() => setDragIndex(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleDropReorder(idx)}
                    style={{
                      marginLeft: isChild ? '2rem' : '0',
                      padding: '0.65rem 0.85rem',
                      border: `1px solid ${isBroken ? '#F59E0B' : '#E2E8F0'}`,
                      borderRadius: 8,
                      backgroundColor: dragIndex === idx ? '#EFF6FF' : isChild ? '#F8FAFC' : '#fff',
                      display: 'grid',
                      gridTemplateColumns: '24px 1fr 1fr auto',
                      gap: '0.6rem',
                      alignItems: 'center',
                      cursor: 'grab',
                    }}
                  >
                    <span title="Drag to reorder" style={{ color: '#94A3B8', fontWeight: 800, userSelect: 'none' }}>⋮⋮</span>

                    <input
                      type="text"
                      value={item.label}
                      onChange={(e) =>
                        setMenuItems((prev) => prev.map((it, i) => (i === idx ? { ...it, label: e.target.value } : it)))
                      }
                      className="admin-input"
                      style={{ fontSize: '0.82rem', fontWeight: 700 }}
                    />

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <input
                        type="text"
                        value={item.url}
                        onChange={(e) =>
                          setMenuItems((prev) => prev.map((it, i) => (i === idx ? { ...it, url: e.target.value } : it)))
                        }
                        className="admin-input"
                        style={{ fontSize: '0.78rem', fontFamily: 'monospace' }}
                      />
                      {isBroken && (
                        <span title="Broken internal route warning" style={{ fontSize: '0.68rem', backgroundColor: '#FEF3C7', color: '#B45309', padding: '2px 6px', borderRadius: 4, fontWeight: 700 }}>
                          ! 404?
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                      <button
                        type="button"
                        onClick={() => toggleIndent(idx)}
                        disabled={!isChild && idx === 0}
                        title={isChild ? 'Move to Top-Level' : 'Nest as Sub-Item'}
                        className="admin-btn admin-btn-secondary admin-btn-sm"
                      >
                        {isChild ? '← Outdent' : '→ Sub'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setMenuItems((prev) => prev.map((it, i) => (i === idx ? { ...it, isMegaMenu: !it.isMegaMenu } : it)))
                        }
                        className="admin-btn admin-btn-secondary admin-btn-sm"
                        style={{ backgroundColor: item.isMegaMenu ? '#DBEAFE' : undefined }}
                      >
                        Mega
                      </button>
                      <button
                        type="button"
                        onClick={() => setMenuItems((prev) => prev.filter((_, i) => i !== idx))}
                        className="admin-btn admin-btn-danger admin-btn-sm"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
