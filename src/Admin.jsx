import { useState, useEffect, useCallback } from "react";
import { api } from "./api";

export default function Admin({ token }) {
  const [tab, setTab] = useState("evaluations");
  const [d, setD] = useState({ evals: [], subs: [], asg: [], evs: [] });
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    try {
      const [evals, subs, asg, evs] = await Promise.all([
        api("/admin/evaluations", { token }), api("/admin/submissions", { token }),
        api("/admin/assignments", { token }), api("/admin/evaluators", { token }),
      ]);
      setD({ evals, subs, asg, evs }); setErr("");
    } catch (ex) { setErr(ex.message); }
  }, [token]);
  useEffect(() => { load(); }, [load]);

  // Runs an admin action, shows the server's message on failure, and reloads from the database.
  async function run(fn) {
    try { await fn(); setErr(""); } catch (ex) { setErr(ex.message); }
    load();
  }
  const call = (path, method, body) => api(path, { method, body, token });

  return (
    <main>
      <nav>
        {[["evaluations", "Evaluations"], ["assignments", "Assignments"], ["submissions", "Submissions"]].map(([k, label]) => (
          <button key={k} className={tab === k ? "tab on" : "tab"} onClick={() => setTab(k)}>{label}</button>
        ))}
      </nav>
      {err && <p className="err">{err}</p>}

      {tab === "evaluations" && (
        <>
          <h2>All evaluations ({d.evals.length})</h2>
          {d.evals.length === 0 ? <p className="muted">No evaluations submitted yet.</p> : (
            <table>
              <thead><tr><th>Submission</th><th>Candidate</th><th>Evaluator</th><th>Score</th><th>Remarks</th><th>Submitted</th></tr></thead>
              <tbody>{d.evals.map((e) => (
                <tr key={e.id}><td>{e.submissionTitle}</td><td>{e.candidateName}</td><td>{e.evaluatorName}</td>
                  <td>{e.score} / {e.maxScore}</td><td>{e.remarks}</td><td>{new Date(e.submittedAt).toLocaleString()}</td></tr>
              ))}</tbody>
            </table>
          )}
        </>
      )}

      {tab === "submissions" && (
        <>
          <NewSubmission onCreate={(b) => run(() => call("/admin/submissions", "POST", b))} />
          <h2>Submissions ({d.subs.length})</h2>
          {d.subs.length === 0 ? <p className="muted">Create a submission, then assign it to an evaluator.</p> : (
            <table>
              <thead><tr><th>Title</th><th>Candidate</th><th>Description</th><th>Created</th></tr></thead>
              <tbody>{d.subs.map((s) => (
                <tr key={s.id}><td>{s.title}</td><td>{s.candidateName}</td><td>{s.description}</td><td>{new Date(s.createdAt).toLocaleString()}</td></tr>
              ))}</tbody>
            </table>
          )}
        </>
      )}

      {tab === "assignments" && (
        <>
          <NewAssignment subs={d.subs} evs={d.evs} onCreate={(b) => run(() => call("/admin/assignments", "POST", b))} />
          <h2>Assignments ({d.asg.length})</h2>
          {d.asg.length === 0 ? <p className="muted">No assignments yet.</p> : (
            <table>
              <thead><tr><th>Submission</th><th>Candidate</th><th>Evaluator</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>{d.asg.map((a) => (
                <AssignmentRow key={a.id} a={a} evs={d.evs}
                  onReassign={(evaluatorId) => run(() => call("/admin/assignments/" + a.id, "PUT", { evaluatorId }))}
                  onDelete={() => window.confirm("Delete this assignment?") && run(() => call("/admin/assignments/" + a.id, "DELETE"))} />
              ))}</tbody>
            </table>
          )}
        </>
      )}
    </main>
  );
}

function AssignmentRow({ a, evs, onReassign, onDelete }) {
  const [ev, setEv] = useState("");
  const locked = a.status === "COMPLETED";
  return (
    <tr>
      <td>{a.submissionTitle}</td><td>{a.candidateName}</td><td>{a.evaluatorName}</td>
      <td><span className={locked ? "badge final" : "badge"}>{a.status}</span></td>
      <td>{locked ? <span className="muted">Locked: evaluation is final</span> : (
        <div className="row">
          <select value={ev} onChange={(e) => setEv(e.target.value)}>
            <option value="">Reassign to...</option>
            {evs.filter((x) => x.id !== a.evaluatorId).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
          <button className="ghost" disabled={!ev} onClick={() => { onReassign(ev); setEv(""); }}>Reassign</button>
          <button className="danger" onClick={onDelete}>Delete</button>
        </div>
      )}</td>
    </tr>
  );
}

function NewSubmission({ onCreate }) {
  const [f, setF] = useState({ title: "", candidateName: "", description: "" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <form className="card" onSubmit={(e) => { e.preventDefault(); onCreate(f); setF({ title: "", candidateName: "", description: "" }); }}>
      <h3>New submission</h3>
      <div className="row">
        <label>Title<input required value={f.title} onChange={set("title")} /></label>
        <label>Candidate name<input required value={f.candidateName} onChange={set("candidateName")} /></label>
      </div>
      <label>Description<textarea rows="2" value={f.description} onChange={set("description")} /></label>
      <button>Add submission</button>
    </form>
  );
}

function NewAssignment({ subs, evs, onCreate }) {
  const [submissionId, setS] = useState("");
  const [evaluatorId, setE] = useState("");
  return (
    <form className="card" onSubmit={(e) => { e.preventDefault(); onCreate({ submissionId, evaluatorId }); setS(""); setE(""); }}>
      <h3>New assignment</h3>
      {(subs.length === 0 || evs.length === 0) && <p className="muted">You need at least one submission and one registered evaluator.</p>}
      <div className="row">
        <label>Submission
          <select required value={submissionId} onChange={(e) => setS(e.target.value)}>
            <option value="">Choose...</option>{subs.map((s) => <option key={s.id} value={s.id}>{s.title} ({s.candidateName})</option>)}
          </select>
        </label>
        <label>Evaluator
          <select required value={evaluatorId} onChange={(e) => setE(e.target.value)}>
            <option value="">Choose...</option>{evs.map((x) => <option key={x.id} value={x.id}>{x.name} ({x.email})</option>)}
          </select>
        </label>
      </div>
      <button>Assign</button>
    </form>
  );
}
