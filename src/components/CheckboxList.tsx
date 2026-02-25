/**
 * Reusable checkbox-list panel for selecting quiz categories.
 */
import React from 'react'
import { useI18n } from '../i18n'

interface Item {
  id: string
  label: string
}

interface Props {
  title: string
  items: Item[]
  selected: Set<string>
  onChange: (selected: Set<string>) => void
}

export default function CheckboxList({ title, items, selected, onChange }: Props) {
  const { t } = useI18n()
  const toggle = (id: string) => {
    const next = new Set(selected)
    if (next.has(id)) {
      if (next.size > 1) next.delete(id) // keep at least 1
    } else {
      next.add(id)
    }
    onChange(next)
  }

  const toggleAll = () => {
    if (selected.size === items.length) {
      // deselect all → keep only first
      onChange(new Set([items[0].id]))
    } else {
      onChange(new Set(items.map(i => i.id)))
    }
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-semibold text-white">{title}</h2>
        <button
          className="text-xs text-primary-400 hover:text-primary-300 focus:outline-none
                     focus:ring-1 focus:ring-primary-400 rounded px-1"
          onClick={toggleAll}
        >
          {selected.size === items.length ? t('settings.selectNone') : t('settings.selectAll')}
        </button>
      </div>
      <div className="space-y-1 max-h-64 overflow-y-auto pr-1">
        {items.map(item => (
          <label
            key={item.id}
            className="flex items-center gap-3 py-1.5 px-2 rounded-lg cursor-pointer
                       hover:bg-slate-700 transition-colors select-none"
          >
            <input
              type="checkbox"
              className="w-4 h-4 accent-primary-500 cursor-pointer"
              checked={selected.has(item.id)}
              onChange={() => toggle(item.id)}
              aria-label={item.label}
            />
            <span className="text-sm text-slate-200">{item.label}</span>
          </label>
        ))}
      </div>
    </div>
  )
}
