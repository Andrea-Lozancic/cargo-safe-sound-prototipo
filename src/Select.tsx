import React from 'react';
import { createPortal } from 'react-dom';

// Menu a tendina personalizzato: stesse props di <select> con figli <option>, onChange riceve { target: { value } }.
export default function Select({ children, value, onChange, className, style, disabled, id, ...aria }: any) {
  const opts = React.Children.toArray(children).filter((c: any) => c && c.type === 'option').map((c: any) => ({ v: String(c.props.value ?? ''), l: c.props.children }));
  const cur = Math.max(0, opts.findIndex((o) => o.v === String(value ?? '')));
  const [open, setOpen] = React.useState(false);
  const [act, setAct] = React.useState(cur);
  const [pos, setPos] = React.useState<any>(null);
  const btn = React.useRef<HTMLButtonElement>(null);
  const list = React.useRef<HTMLUListElement>(null);
  const lid = (id || 'cs') + '-list';

  const show = () => {
    const r = btn.current!.getBoundingClientRect();
    const below = innerHeight - r.bottom, h = Math.min(288, opts.length * 40 + 8);
    setPos({ left: r.left, width: r.width, ...(below < h + 8 && r.top > below ? { bottom: innerHeight - r.top + 4 } : { top: r.bottom + 4 }), dark: !!btn.current!.closest('.shell.drv main, .overlay.drv') });
    setAct(cur); setOpen(true);
  };
  const close = (focus = true) => { setOpen(false); if (focus) btn.current?.focus(); };
  const pick = (i: number) => { const o = opts[i]; close(); if (o && o.v !== String(value ?? '')) onChange?.({ target: { value: o.v }, currentTarget: { value: o.v } }); };

  React.useEffect(() => {
    if (!open) return;
    const out = (e: Event) => { if (!btn.current?.contains(e.target as Node) && !list.current?.contains(e.target as Node)) close(false); };
    const scr = (e: Event) => { if (!list.current?.contains(e.target as Node)) close(false); };
    document.addEventListener('pointerdown', out); addEventListener('scroll', scr, true); addEventListener('resize', scr);
    return () => { document.removeEventListener('pointerdown', out); removeEventListener('scroll', scr, true); removeEventListener('resize', scr); };
  }, [open]);
  React.useEffect(() => { if (open) list.current?.children[act]?.scrollIntoView({ block: 'nearest' }); }, [open, act]);

  const key = (e: React.KeyboardEvent) => {
    const n = opts.length, k = e.key;
    if (!open) { if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(k)) { e.preventDefault(); show(); } return; }
    if (k === 'ArrowDown') setAct((a) => Math.min(n - 1, a + 1));
    else if (k === 'ArrowUp') setAct((a) => Math.max(0, a - 1));
    else if (k === 'Home') setAct(0);
    else if (k === 'End') setAct(n - 1);
    else if (k === 'Enter' || k === ' ') pick(act);
    else if (k === 'Escape') { e.stopPropagation(); close(); }
    else if (k === 'Tab') { setOpen(false); return; }
    else if (k.length === 1) { const i = opts.findIndex((o, j) => j > act && String(o.l).toLowerCase().startsWith(k.toLowerCase())); const f = i >= 0 ? i : opts.findIndex((o) => String(o.l).toLowerCase().startsWith(k.toLowerCase())); if (f >= 0) setAct(f); }
    else return;
    e.preventDefault();
  };

  return (
    <>
      <button ref={btn} type="button" id={id} className={`${className || 'select'} cs-btn`} style={style} disabled={disabled} {...aria}
        role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? lid : undefined}
        aria-activedescendant={open ? `${lid}-${act}` : undefined}
        onClick={() => (open ? close() : show())} onKeyDown={key}>
        <span className="cs-val">{opts[cur]?.l}</span>
      </button>
      {open && pos ? createPortal(
        <ul ref={list} id={lid} role="listbox" className={`cs-list${pos.dark ? ' cs-dark' : ''}`} aria-labelledby={id}
          style={{ left: pos.left, minWidth: pos.width, top: pos.top, bottom: pos.bottom }}>
          {opts.map((o, i) => (
            <li key={i} id={`${lid}-${i}`} role="option" aria-selected={i === cur}
              className={`cs-opt${i === act ? ' cs-act' : ''}${i === cur ? ' cs-sel' : ''}`}
              onPointerEnter={() => setAct(i)} onPointerDown={(e) => e.preventDefault()} onClick={() => pick(i)}>{o.l}</li>
          ))}
        </ul>, document.body) : null}
    </>
  );
}
