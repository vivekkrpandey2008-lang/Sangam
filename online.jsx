import React, { useEffect, useState } from "react";

// Jamendo: free key from devportal.jamendo.com. Archive: no key, 78rpm up to 1965.
async function json(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(r.status);
  return r.json();
}

async function findOld(q) {
  const words = q.replace(/[^\p{L}\p{M}\p{N} ]/gu, " ").trim();
  const query = `(${words}) AND mediatype:audio AND collection:78rpm AND date:[1890-01-01 TO 1965-12-31]`;
  const d = await json(
    "https://archive.org/advancedsearch.php?output=json&rows=20&fl[]=identifier&fl[]=title&fl[]=creator&q=" +
      encodeURIComponent(query),
  );
  return d.response.docs.map((s) => ({
    key: s.identifier,
    name: String(s.title ?? s.identifier),
    artist: String(s.creator ?? "Unknown"),
    url: async () => {
      const m = await json("https://archive.org/metadata/" + s.identifier);
      const f = m.files.find((f) => f.name.toLowerCase().endsWith(".mp3"));
      if (!f) throw new Error("No MP3");
      return `https://archive.org/cors/${s.identifier}/${encodeURIComponent(f.name)}`;
    },
  }));
}

async function findNew(q, key) {
  const d = await json(
    `https://api.jamendo.com/v3.0/tracks/?format=json&limit=20&client_id=${encodeURIComponent(key)}&search=${encodeURIComponent(q)}`,
  );
  if (d.headers.status !== "success") throw new Error(d.headers.error_message);
  return d.results
    .filter((s) => s.audiodownload_allowed && s.audiodownload)
    .map((s) => ({
      key: s.id,
      name: s.name,
      artist: s.artist_name,
      url: async () => s.audiodownload,
      stream: s.audio,
    }));
}

export function Online({ query, save, play }) {
  const [key, setKey] = useState(() => localStorage.getItem("jamendo") ?? "");
  const [list, setList] = useState([]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(job, wait) {
    setBusy(true);
    setNote(wait);
    try {
      await job();
    } catch {
      setNote("Nahi ho paya. Internet ya key check karein.");
    }
    setBusy(false);
  }
  useEffect(() => {
    const q = query.trim();
    let live = true;
    setList([]);
    setNote(q ? "Online dhoondh rahe hain…" : "");
    if (!q) return;
    const timer = setTimeout(async () => {
      const done = await Promise.allSettled([findOld(q), key ? findNew(q, key) : []]);
      if (!live) return;
      const found = done.flatMap((r) => r.value ?? []);
      setList(found);
      setNote(
        done.some((r) => r.status === "rejected")
          ? "Kuch results nahi aaye. Internet ya key check karein."
          : found.length ? "" : "Online kuch nahi mila",
      );
    }, 700);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [query, key]);
  const download = (s) =>
    run(async () => {
      const r = await fetch(await s.url());
      if (!r.ok) throw new Error(r.status);
      const name = `${s.name} - ${s.artist}`.replace(/[\\/.]/g, " ");
      save(new File([await r.blob()], "dl~" + name + ".mp3", { type: "audio/mpeg" }));
      setNote("Download ho gaya: " + s.name);
    }, "Download ho raha hai…");

  const listen = (s) =>
    run(async () => {
      play(s, s.stream ?? (await s.url()));
      setNote("");
    }, "Load ho raha hai…");

  return (
    <div className="online">
      <h2>Online</h2>
      <input
        aria-label="Jamendo client ID"
        placeholder="Jamendo client ID"
        value={key}
        onChange={(e) => {
          setKey(e.target.value.trim());
          localStorage.setItem("jamendo", e.target.value.trim());
        }}
      />
      <p role="status">{note}</p>
      {list.map((s) => (
        <div className="result" key={s.key}>
          <button disabled={busy} onClick={() => listen(s)}>
            ▶ {s.name} <small>{s.artist}</small>
          </button>
          <button aria-label={"Download " + s.name} disabled={busy} onClick={() => download(s)}>
            ⬇
          </button>
        </div>
      ))}
    </div>
  );
}
