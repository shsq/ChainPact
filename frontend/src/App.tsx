import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#818cf8";

const ABI = [
  { name: "create", type: "function", stateMutability: "nonpayable", inputs: [{ name: "title", type: "string" }, { name: "terms", type: "string" }, { name: "parties", type: "address[]" }], outputs: [{ type: "uint256" }] },
  { name: "sign", type: "function", stateMutability: "nonpayable", inputs: [{ name: "pactId", type: "uint256" }], outputs: [] },
  { name: "complete", type: "function", stateMutability: "nonpayable", inputs: [{ name: "pactId", type: "uint256" }], outputs: [] },
  { name: "void_", type: "function", stateMutability: "nonpayable", inputs: [{ name: "pactId", type: "uint256" }], outputs: [] },
  { name: "getPact", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "creator", type: "address" }, { name: "title", type: "string" }, { name: "terms", type: "string" }, { name: "parties", type: "address[]" }, { name: "signers", type: "address[]" }, { name: "state", type: "uint8" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getMyPacts", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "hasSigned", type: "function", stateMutability: "view", inputs: [{ name: "pactId", type: "uint256" }, { name: "party", type: "address" }], outputs: [{ type: "bool" }] },
  { name: "totalPacts", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;

const STATE_LABELS = ["Draft", "Active", "Completed", "Voided"];
const STATE_COLORS = ["#94a3b8", "#4ade80", ACCENT, "#f87171"];

const s: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", background: "#080b14", color: "#e2e8f0", fontFamily: "Inter,sans-serif", padding: "24px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 },
  title: { fontSize: 24, fontWeight: 700, color: ACCENT },
  tabs: { display: "flex", gap: 8, marginBottom: 24 },
  tab: (a: boolean) => ({ padding: "8px 20px", borderRadius: 8, border: "none", cursor: "pointer", background: a ? ACCENT : "#1e2533", color: a ? "#000" : "#94a3b8", fontWeight: 600 }),
  card: { background: "#111827", borderRadius: 12, padding: 20, marginBottom: 16, border: "1px solid #1e2533" },
  label: { display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 },
  input: { width: "100%", background: "#1e2533", border: "1px solid #374151", borderRadius: 8, padding: "10px 14px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" as const, marginBottom: 14 },
  btn: { background: ACCENT, color: "#000", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, cursor: "pointer", fontSize: 14, marginRight: 8 },
};

type Pact = { creator: string; title: string; terms: string; parties: string[]; signers: string[]; state: number; createdAt: bigint };

function PactCard({ id }: { id: bigint }) {
  const { address } = useAccount();
  const { data } = useReadContract({ address: ADDR, abi: ABI, functionName: "getPact", args: [id] });
  const { data: signed } = useReadContract({ address: ADDR, abi: ABI, functionName: "hasSigned", args: [id, address ?? "0x0000000000000000000000000000000000000000"] });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading } = useWaitForTransactionReceipt({ hash });
  if (!data) return null;
  const p = data as Pact;
  const isParty = p.parties.some(a => a.toLowerCase() === address?.toLowerCase()) || p.creator.toLowerCase() === address?.toLowerCase();
  const isCreator = p.creator.toLowerCase() === address?.toLowerCase();
  const allSigned = p.signers.length === p.parties.length;
  return (
    <div style={s.card}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
        <span style={{ fontWeight: 700, fontSize: 16 }}>📜 {p.title}</span>
        <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 12, background: STATE_COLORS[p.state] + "22", color: STATE_COLORS[p.state] }}>{STATE_LABELS[p.state]}</span>
      </div>
      <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 10, whiteSpace: "pre-wrap" as const }}>{p.terms}</div>
      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 6 }}>
        Parties: {p.parties.length} • Signed: {p.signers.length}/{p.parties.length}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap" as const, gap: 6, marginBottom: 12 }}>
        {p.parties.map((party, i) => {
          const hasSigned = p.signers.some(s => s.toLowerCase() === party.toLowerCase());
          return <span key={i} style={{ fontSize: 11, padding: "2px 10px", borderRadius: 12, background: hasSigned ? "#15803d22" : "#1e2533", color: hasSigned ? "#4ade80" : "#64748b" }}>{party.slice(0, 10)}... {hasSigned ? "✓" : "..."}</span>;
        })}
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        {p.state === 0 && isParty && !signed && (
          <button style={{ ...s.btn, opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "sign", args: [id] })} disabled={isPending || isLoading}>Sign Pact ✍️</button>
        )}
        {p.state === 1 && isCreator && allSigned && (
          <button style={{ ...s.btn, opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "complete", args: [id] })} disabled={isPending || isLoading}>Mark Complete ✓</button>
        )}
        {(p.state === 0 || p.state === 1) && isCreator && (
          <button style={{ ...s.btn, background: "#374151", color: "#f87171", opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "void_", args: [id] })} disabled={isPending || isLoading}>Void</button>
        )}
        {signed && p.state === 0 && <span style={{ fontSize: 12, color: "#4ade80", alignSelf: "center" }}>✓ Signed</span>}
      </div>
    </div>
  );
}

export default function App() {
  const { isConnected } = useAccount();
  const [tab, setTab] = useState<"my" | "create">("my");
  const [form, setForm] = useState({ title: "", terms: "", parties: [""] });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: confirming } = useWaitForTransactionReceipt({ hash });
  const { data: myPacts } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyPacts" });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalPacts" });

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div><div style={s.title}>📜 ChainPact</div><div style={{ fontSize: 13, color: "#64748b" }}>Multi-party agreements on-chain • {total?.toString() ?? 0} pacts</div></div>
        <ConnectButton />
      </div>
      {!isConnected ? <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>Connect wallet to create or sign pacts</div> : (
        <>
          <div style={s.tabs}>
            <button style={s.tab(tab === "my")} onClick={() => setTab("my")}>My Pacts</button>
            <button style={s.tab(tab === "create")} onClick={() => setTab("create")}>Create Pact</button>
          </div>
          {tab === "my" && <div>{(myPacts as bigint[])?.length ? (myPacts as bigint[]).map(id => <PactCard key={id.toString()} id={id} />) : <div style={{ color: "#64748b", padding: 20 }}>No pacts yet</div>}</div>}
          {tab === "create" && (
            <div style={s.card}>
              <div style={{ fontWeight: 700, marginBottom: 16 }}>Create a Pact</div>
              <label style={s.label}>Title</label>
              <input style={s.input} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Partnership Agreement, Revenue Share..." />
              <label style={s.label}>Terms</label>
              <textarea style={{ ...s.input, minHeight: 120, resize: "vertical" as const }} value={form.terms} onChange={e => setForm({ ...form, terms: e.target.value })} placeholder="Write the terms of the agreement..." />
              <label style={s.label}>Parties (addresses that must sign)</label>
              {form.parties.map((p, i) => (
                <input key={i} style={{ ...s.input, marginBottom: 8 }} value={p} onChange={e => { const ps = [...form.parties]; ps[i] = e.target.value; setForm({ ...form, parties: ps }); }} placeholder={`Party ${i + 1} address 0x...`} />
              ))}
              <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
                <button style={{ ...s.btn, background: "#1e2533", color: "#94a3b8", fontSize: 12, padding: "6px 12px" }} onClick={() => setForm({ ...form, parties: [...form.parties, ""] })}>+ Add Party</button>
                {form.parties.length > 1 && <button style={{ ...s.btn, background: "#1e2533", color: "#94a3b8", fontSize: 12, padding: "6px 12px" }} onClick={() => setForm({ ...form, parties: form.parties.slice(0, -1) })}>- Remove</button>}
              </div>
              <button style={{ ...s.btn, opacity: (isPending || confirming) ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "create", args: [form.title, form.terms, form.parties.filter(p => p.trim()) as `0x${string}`[]] })} disabled={isPending || confirming}>
                {isPending || confirming ? "Creating..." : "Create Pact 📜"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
