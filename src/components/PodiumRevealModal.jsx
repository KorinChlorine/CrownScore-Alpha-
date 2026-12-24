import { useState } from 'react';
import { Award, Sparkles, Trophy, X } from 'lucide-react';

export function PodiumRevealModal({ event, standings, onClose }) {
  const [revealStep, setRevealStep] = useState(0); // 0=hidden, 1=3rd, 2=2nd, 3=1st
  const first = standings[0];
  const second = standings[1];
  const third = standings[2];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        style={{ maxWidth: 820, textAlign: 'center', padding: 32 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="row" style={{ marginBottom: 10 }}>
          <span className="pill pill-purple">
            <Sparkles size={13} /> Official Winners Stage
          </span>
          <button className="btn btn-quiet btn-sm" onClick={onClose}>
            <X size={16} /> Close
          </button>
        </div>

        <h1 className="page-title" style={{ fontSize: 32 }}>
          {event.name}
        </h1>
        <p className="muted" style={{ marginTop: 6 }}>
          Click reveal to unveil official verified placements on stage.
        </p>

        <div className="podium-stage">
          {/* 2nd Place */}
          <div className={`podium-col ${revealStep < 2 ? 'hidden-slot' : ''}`}>
            <span className="pill">2nd Place</span>
            <h2 style={{ margin: '14px 0 4px', fontSize: 20 }}>
              {revealStep >= 2 && second ? second.contestant.name : '— — —'}
            </h2>
            <div className="label">
              {revealStep >= 2 && second ? second.contestant.representation : 'Locked'}
            </div>
            <div className="metric" style={{ fontSize: 24, marginTop: 12, color: '#e9d5ff' }}>
              {revealStep >= 2 && second ? second.finalScore.toFixed(2) : '••.••'}
            </div>
          </div>

          {/* 1st Place */}
          <div className={`podium-col first ${revealStep < 3 ? 'hidden-slot' : ''}`}>
            <div className="rank-num top" style={{ margin: '0 auto 12px', width: 44, height: 44 }}>
              <Trophy size={22} />
            </div>
            <span className="pill pill-purple">Grand Winner</span>
            <h2 style={{ margin: '14px 0 4px', fontSize: 24 }}>
              {revealStep >= 3 && first ? first.contestant.name : '— — —'}
            </h2>
            <div className="label">
              {revealStep >= 3 && first ? first.contestant.representation : 'Locked'}
            </div>
            <div className="metric" style={{ fontSize: 32, marginTop: 12, color: '#f5d0fe' }}>
              {revealStep >= 3 && first ? first.finalScore.toFixed(2) : '••.••'}
            </div>
          </div>

          {/* 3rd Place */}
          <div className={`podium-col ${revealStep < 1 ? 'hidden-slot' : ''}`}>
            <span className="pill">3rd Place</span>
            <h2 style={{ margin: '14px 0 4px', fontSize: 20 }}>
              {revealStep >= 1 && third ? third.contestant.name : '— — —'}
            </h2>
            <div className="label">
              {revealStep >= 1 && third ? third.contestant.representation : 'Locked'}
            </div>
            <div className="metric" style={{ fontSize: 24, marginTop: 12, color: '#e9d5ff' }}>
              {revealStep >= 1 && third ? third.finalScore.toFixed(2) : '••.••'}
            </div>
          </div>
        </div>

        {(event.specialAwards || []).length > 0 && revealStep >= 3 && (
          <div className="glass-inner" style={{ marginBottom: 18 }}>
            <div className="label" style={{ marginBottom: 10 }}>
              Special Distinctions
            </div>
            <div className="actions" style={{ justifyContent: 'center' }}>
              {event.specialAwards.map((aw) => {
                const winner = event.contestants.find((c) => c.id === aw.contestantId);
                return (
                  <span key={aw.id} className="pill pill-purple">
                    <Award size={13} /> {aw.title}: {winner?.name || 'TBA'}
                  </span>
                );
              })}
            </div>
          </div>
        )}

        <div className="actions" style={{ justifyContent: 'center' }}>
          {revealStep < 3 ? (
            <button
              className="btn btn-primary"
              onClick={() => setRevealStep((s) => s + 1)}
            >
              {revealStep === 0
                ? 'Reveal 3rd Place'
                : revealStep === 1
                  ? 'Reveal 2nd Place'
                  : 'Reveal Grand Winner'}
            </button>
          ) : (
            <button className="btn btn-glass" onClick={() => setRevealStep(0)}>
              Reset Stage
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
