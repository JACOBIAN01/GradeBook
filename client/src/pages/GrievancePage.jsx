import { useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { api } from '../api/ApiClient.js';
import { APP_CONFIG } from '../config/app.js';
import SubjectCard from '../components/SubjectCard.jsx';

export default function GrievancePage() {
  const { subjects } = useOutletContext();
  const max = APP_CONFIG.grievanceMaxLength;

  const [category, setCategory] = useState(subjects[0]?.subject ?? '');
  const selected = subjects.find((s) => s.subject === category);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [submittedId, setSubmittedId] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    if (busy) return;
    if (!text.trim()) {
      setError('Describe your grievance before submitting.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      const { id } = await api.submitGrievance(category, text);
      setSubmittedId(id);
      setText('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (submittedId) {
    return (
      <section className="confirmation paper" aria-live="polite">
        <h1 className="page-title">Grievance submitted</h1>
        <p className="lede">Keep this reference ID. Track its status and your instructor’s reply under My grievances.</p>
        <p className="reference">{submittedId}</p>
        <div className="actions">
          <Link className="btn" to="/grievances">View my grievances</Link>
          <Link className="btn btn--outline" to="/">Back to marks</Link>
          <button type="button" className="btn btn--outline" onClick={() => setSubmittedId('')}>
            Submit another
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="grievance">
      <Link className="back-link" to="/">Back to marks</Link>
      <h1 className="page-title">Raise a grievance</h1>
      <p className="lede">Pick the subject, check its marks and remarks, then tell us what you’d like reviewed.</p>

      <form className="form" onSubmit={handleSubmit}>
        <label className="field grievance__subject">
          <span className="field__label">Subject</span>
          <select value={category} onChange={(e) => setCategory(e.target.value)} required>
            {subjects.map((s) => <option key={s.subject} value={s.subject}>{s.subject}</option>)}
          </select>
        </label>

        {/* The sheet being disputed, so students can point at the exact remark. Keyed so the ring redraws on change. */}
        {selected && (
          <div className="grievance__preview">
            <p className="grievance__preview-label">Your current marks</p>
            <SubjectCard key={selected.subject} subject={selected} />
          </div>
        )}

        <div className="paper paper--form grievance__write">
          <label className="field">
            <span className="field__label">Your grievance</span>
            <textarea
              className="ruled"
              rows={8}
              maxLength={max}
              required
              aria-invalid={Boolean(error) && !text.trim()}
              value={text}
              onChange={(e) => setText(e.target.value)}
              aria-describedby="grievance-count"
            />
            <span id="grievance-count" className="field__hint">{text.length} / {max} characters</span>
          </label>

          {error && <p className="form__error" role="alert">{error}</p>}

          <button type="submit" className="btn" aria-busy={busy}>
            {busy ? 'Submitting…' : 'Submit grievance'}
          </button>
        </div>
      </form>
    </section>
  );
}
