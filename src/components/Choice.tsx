/** One question with a few answers, where exactly one is chosen. */
export function Choice<K extends string | number>({ title, options, value, onPick }: { title: string; options: Record<K, string>; value: K; onPick(k: K): void }) {
  return (
    <fieldset>
      <legend>{title}</legend>
      <div className="pick">
        {(Object.entries(options) as [string, string][]).map(([k, label]) => (
          <button key={k} type="button" aria-pressed={String(value) === k} onClick={() => onPick((typeof value === 'number' ? Number(k) : k) as K)}>{label}</button>
        ))}
      </div>
    </fieldset>
  );
}
