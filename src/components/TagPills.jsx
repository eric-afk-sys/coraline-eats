export default function TagPills({ options, selected, onChange, emojiMap = {} }) {
  const toggle = (opt) =>
    onChange(selected.includes(opt) ? selected.filter((x) => x !== opt) : [...selected, opt])
  return (
    <div className="tag-pills">
      {options.map((opt) => (
        <button
          key={opt}
          type="button"
          className={`pill ${selected.includes(opt) ? 'pill--on' : ''}`}
          aria-pressed={selected.includes(opt)}
          onClick={() => toggle(opt)}
        >
          {emojiMap[opt] ? `${emojiMap[opt]} ` : ''}{opt}
        </button>
      ))}
    </div>
  )
}
