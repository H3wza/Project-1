import { NextIcon, PrevIcon } from './icons';

/** Two arrows and "2 of 5". Nothing is shown when there is only one page. */
export function Flip({ page, pages, onPage, what }: { page: number; pages: number; onPage(n: number): void; what: string }) {
  if (pages < 2) return null;
  return (
    <div className="flip" role="group" aria-label={`Turn to other ${what}`}>
      <button type="button" className="round" aria-label={`Previous ${what}`} disabled={page <= 0} onClick={() => onPage(page - 1)}><PrevIcon /></button>
      <span role="status">{page + 1} of {pages}</span>
      <button type="button" className="round" aria-label={`Next ${what}`} disabled={page >= pages - 1} onClick={() => onPage(page + 1)}><NextIcon /></button>
    </div>
  );
}
