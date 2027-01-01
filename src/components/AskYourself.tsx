// For someone without live ideas: they carry the question to their own Claude chat, and bring the answer back.
import { useState } from 'react';
import { question, takeAnswer } from '../lib/session';
import { CopyOut } from './CopyOut';
import { Popup } from './Popup';

export function AskYourself({ onClose }: { onClose(): void }) {
  const [answer, setAnswer] = useState(''), [problem, setProblem] = useState('');
  const show = (e: React.FormEvent) => { e.preventDefault(); if (takeAnswer(answer)) onClose(); else setProblem('There are no ideas in that text. Copy Claude’s whole answer and paste it again.'); };
  return (
    <Popup title="Ask Claude yourself" onClose={onClose}>
      <p>Get ideas made for your answers, with your own free Claude account.</p>
      <ol className="two-steps">
        <li><b>Take the question to Claude</b><p>Copy it, and paste it into a new chat.</p>
          <div className="more"><CopyOut label="Copy the question" text={question} /><a className="link" href="https://claude.ai/new" target="_blank" rel="noreferrer">Open Claude</a></div></li>
        <li><form onSubmit={show}><label htmlFor="answer">Bring the answer back</label>
          <textarea id="answer" rows={3} placeholder="Paste Claude’s whole answer here" autoComplete="off" spellCheck={false} value={answer} onChange={e => { setAnswer(e.target.value); setProblem(''); }} />
          {problem && <p className="bad" role="alert">{problem}</p>}
          <button className="main" disabled={!answer.trim()}>Show my ideas</button></form></li>
      </ol>
    </Popup>
  );
}
