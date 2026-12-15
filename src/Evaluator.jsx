import { useState, useEffect, useCallback } from "react";
import { api } from "./api";

export default function Evaluator({ token }) {
  const [assignments, setAssignments] = useState([]);
  const [evals, setEvals] = useState([]);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    try {
      const [a, e] = await Promise.all([api("/assignments/mine", { token }), api("/evaluations/mine", { token })]);
      setAssignments(a); setEvals(e); setErr("");
    } catch (ex) { setErr(ex.message); }
  }, [token]);
  useEffect(() => { load(); }, [load]);

  const byAssignment = Object.fromEntries(evals.map((e) => [e.assignmentId, e]));
  const pending = assignments.filter((a) => a.status === "ASSIGNED");
  const done = assignments.filter((a) => a.status === "COMPLETED");

  return (
    <main>
      {err && <p className="err">{err}</p>}
      <h2>To evaluate ({pending.length})</h2>
      {pending.length === 0 && <p className="muted">Nothing waiting for you. New assignments will appear here.</p>}
      {pending.map((a) => <EvaluateCard key={a.id} a={a} token={token} onDone={load} />)}

      <h2>Submitted ({done.length})</h2>
      {done.length === 0 && <p className="muted">You haven't submitted any evaluations yet.</p>}
      {done.length > 0 && (
        <table>
          <thead><tr><th>Submission</th><th>Candidate</th><th>Score</th><th>Remarks</th><th>Submitted</th></tr></thead>
          <tbody>
            {done.map((a) => {
              const e = byAssignment[a.id];
              return (
                <tr key={a.id}>
                  <td>{a.submissionTitle}</td><td>{a.candidateName}</td>
                  <td>{e ? e.score + " / " + e.maxScore : "-"}</td><td>{e ? e.remarks : "-"}</td>
                  <td>{e ? new Date(e.submittedAt).toLocaleString() : "-"} <span className="badge final">Final</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </main>
  );
}

function EvaluateCard({ a, token, onDone }) {
  const [score, setScore] = useState("");
  const [maxScore, setMaxScore] = useState(100);
  const [remarks, setRemarks] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (!window.confirm("Submit this evaluation? Once submitted, the score and remarks are final and cannot be changed.")) return;
    setBusy(true); setErr("");
    try {
      await api("/evaluations", { method: "POST", token, body: { assignmentId: a.id, score: Number(score), maxScore: Number(maxScore), remarks } });
      onDone();
    } catch (ex) {
      setErr(ex.message);
      if (ex.status === 409) onDone(); // already final: refresh so it moves to "Submitted"
    } finally { setBusy(false); }
  }

  return (
    <form className="card" onSubmit={submit}>
      <h3>{a.submissionTitle} <span className="muted">for {a.candidateName}</span></h3>
      {a.submissionDescription && <p>{a.submissionDescription}</p>}
      <div className="row">
        <label>Score<input required type="number" min="0" max={maxScore} value={score} onChange={(e) => setScore(e.target.value)} /></label>
        <label>Out of<input required type="number" min="1" value={maxScore} onChange={(e) => setMaxScore(e.target.value)} /></label>
      </div>
      <label>Remarks<textarea required rows="3" maxLength="2000" value={remarks} onChange={(e) => setRemarks(e.target.value)} /></label>
      {err && <p className="err">{err}</p>}
      <button disabled={busy}>Submit final evaluation</button>
    </form>
  );
}
