import React, { useState as state, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  House,
  RectangleHorizontal,
  Search,
  Library,
  Heart,
  Shuffle,
  Repeat,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Sun,
  Moon,
  Plus,
  ChevronDown,
  ChevronRight,
  ArrowLeft,
  Volume2,
  VolumeX,
  ListMusic,
  AudioLines,
} from "lucide-react";
import { GlassTabs } from "./glass/glass-tabs";
import { GlassTabBar } from "./glass/glass-tab-bar";
import { GlassInput } from "./glass/glass-input";
import { RangeSlider } from "./glass/controls/RangeSlider";
import { GlassLayer } from "./glass/glass-layer";
import "@fontsource/noto-sans-devanagari/devanagari-900.css";
import "./style.css";
import { Online } from "./online";
const audio = new Audio("./0.mp3"),
  mixes = ["Subah ki chai", "Road trip", "Focus", "Purane gaane"],
  lists = [
    [0, 1],
    [2, 0],
    [1, 0],
    [2, 1],
  ],
  initial = [
    ["Baarish Ke Baad", "Neel Sagar", 4],
    ["Chandni Raat", "Meera Rao", 2],
    ["Safar", "Kabir Sen", 1],
  ].map(([name, artist, art], id) => ({
    name,
    artist,
    art,
    id,
    url: "./" + id + ".mp3",
    length: 30,
  }));
const time = (n) =>
  Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2, "0");
function saved(key, d) {
  const [v, set] = state(
    () => JSON.parse(localStorage.getItem(key) ?? "null") ?? d,
  );
  return [
    v,
    (x) => {
      localStorage.setItem(key, JSON.stringify(x));
      set(x);
    },
  ];
}
function icon(I, title, action, on = false, cls = "") {
  return (
    <Pane
      title={title}
      aria-label={title}
      className={cls + (on ? " on" : "")}
      onClick={action}
    >
      <I fill={on && I === Heart ? "currentColor" : "none"} />
    </Pane>
  );
}
const db = new Promise((resolve, reject) => {
  let r = indexedDB.open("sangam", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("files");
  r.onsuccess = () => resolve(r.result);
  r.onerror = () => reject(r.error);
});
const gpu = document
  .createElement("canvas")
  .getContext("webgl2", { failIfMajorPerformanceCaveat: true });
const accelerated =
  gpu &&
  !/swiftshader|llvmpipe/i.test(
    gpu.getParameter(
      gpu.getExtension("WEBGL_debug_renderer_info")?.UNMASKED_RENDERER_WEBGL ??
        gpu.RENDERER,
    ),
  );
gpu?.getExtension("WEBGL_lose_context")?.loseContext();
function Pane({ as: Host = "button", children, className = "", ...props }) {
  const interactive = Host === "button";
  const tinted = className.includes("primary") || className.includes("active");
  return (
    <Host {...props} data-glass-host="" className={"pane " + className}>
      {accelerated && (tinted || (Host === "aside" && !className)) && (
        <GlassLayer
          surface="liquid"
          material={tinted ? "tinted" : "clear"}
          blur={interactive ? 5 : 14}
          tint={interactive ? 0.24 : 0.49}
          swell={interactive}
          pull={false}
        />
      )}
      {children}
    </Host>
  );
}
const destinations = ["Home", "Search", "Library"].map((value, i) => {
  const Icon = [House, Search, Library][i];
  return { label: value, value, icon: <Icon /> };
});
const filters = ["Playlists", "Albums", "Artists"].map((value) => ({
  label: value,
  value,
}));
function Fader({ light, label, max = 1, value, change }) {
  return accelerated ? (
    <div className="fader">
      <RangeSlider
        label={label}
        showValue={false}
        theme={light ? "light" : "dark"}
        color={light ? "#6042e5" : "#b69fff"}
        value={value}
        onChange={change}
        min={0}
        max={max}
        step={0.01}
        restFrost={0.52}
        startIcon="none"
        endIcon="none"
      />
    </div>
  ) : (
    <input
      type="range"
      aria-label={label}
      style={{ "--fill": (value / max) * 100 + "%" }}
      value={value}
      max={max}
      step=".01"
      onChange={(e) => change(+e.target.value)}
    />
  );
}
function Progress({ light }) {
  const [pos, seek] = state(() => audio.currentTime);
  const [duration, dur] = state(() => audio.duration || 30);
  useEffect(() => {
    const update = () => seek(audio.currentTime);
    const metadata = () => dur(audio.duration || 30);
    audio.addEventListener("timeupdate", update);
    audio.addEventListener("durationchange", metadata);
    return () => {
      audio.removeEventListener("timeupdate", update);
      audio.removeEventListener("durationchange", metadata);
    };
  }, []);
  return (
    <>
      {" "}
      <Fader
        light={light}
        label="Seek"
        value={pos}
        max={duration || 30}
        change={(v) => (audio.currentTime = v)}
      />
      <div className="between">
        <small>{time(pos)}</small>
        <small>{time(duration)}</small>
      </div>
    </>
  );
}
function subscribeWidth(cb) {
  desktop.addEventListener("change", cb);
  return () => desktop.removeEventListener("change", cb);
}
const desktop = window.matchMedia("(min-width: 901px)");
// Keep grapheme clusters (including Hindi vowel signs) together.
const segmenter =
  typeof Intl.Segmenter === "function" ? new Intl.Segmenter("hi") : null;
const Reveal = React.memo(function Reveal({ text }) {
  if (text.length > 64) return <span className="mist">{text}</span>;
  const units = segmenter
    ? Array.from(segmenter.segment(text), (part) => part.segment)
    : Array.from(text);
  const step = Math.max(1, Math.ceil(units.length / 8));
  const parts = [];
  for (let i = 0; i < units.length; i += step) {
    parts.push(
      <span
        aria-hidden="true"
        className="mist"
        style={{ "--delay": Math.round((185 * i) / units.length) + "ms" }}
        key={i}
      >
        {units.slice(i, i + step).join("")}
      </span>,
    );
  }
  return (
    <span className="reveal">
      <span className="sr-only">{text}</span>
      {parts}
    </span>
  );
});
function App() {
  const wide = React.useSyncExternalStore(
    subscribeWidth,
    () => desktop.matches,
  );

  const [songs, setSongs] = state(initial),
    [page, go] = state("Home"),
    [detail, open] = state(""),
    [tab, filter] = state("Playlists"),
    [query, search] = state(""),
    [current, select] = state(0),
    [playing, setPlay] = state(false),
    [light, theme] = saved("light", false),
    [likes, like] = saved("likes", []),
    [recent, history] = saved("recent", [1, 2, 0]),
    [queue, setQueue] = state(null),
    [shuffle, mix] = state(false),
    [repeat, loop] = state(false),
    [full, expand] = state(false),
    [volume, vol] = state(1),
    [error, warn] = state("");
  const index = React.useMemo(
    () => new Map(songs.map((song) => [song.id, song])),
    [songs],
  );
  const all = React.useMemo(
    () => songs.filter((s) => !s.online).map((s) => s.id),
    [songs],
  );
  let track = index.get(current),
    order = queue || all;
  function add(file) {
    let id = file.name + "-" + file.size;
    if (index.has(id)) return;
    const url = URL.createObjectURL(file),
      a = new Audio();
    a.preload = "metadata";
    a.src = url;
    a.onloadedmetadata = () =>
      setSongs((old) =>
        old.some((s) => s.id === id)
          ? old
          : [
              ...old,
              {
                id,
                url,
                artist: file.name.startsWith("dl~") ? "Downloads" : "On this device",
                name: file.name.replace(/^dl~|\.[^.]+$/g, ""),
                length: a.duration,
                art: 3,
              },
            ],
      );
    a.onerror = () => {
      URL.revokeObjectURL(url);
      warn("Unsupported audio format");
    };
  }
  function keep(f) {
    add(f);
    db.then((d) => {
      let t = d.transaction("files", "readwrite");
      t.objectStore("files").put(f, f.name + "-" + f.size);
      t.onabort = () => warn("Storage full");
    }).catch(() => warn("Storage unavailable"));
  }
  useEffect(() => {
    db.then((d) => {
      let r = d.transaction("files").objectStore("files").getAll();
      r.onsuccess = () => r.result.forEach(add);
    }).catch(() => warn("Device storage unavailable"));
    audio.onplaying = () => setPlay(true);
    audio.onpause = () => setPlay(false);
  }, []);
  function play(id, q = order) {
    select(id);
    setQueue(q);
    audio.onloadedmetadata = null;
    audio.src = index.get(id).url;
    audio.play().catch((e) => {
      if (e.name !== "AbortError") warn("Playback unavailable");
    });
    history([id, ...recent.filter((x) => x !== id)]);
  }
  function stream(s, url) {
    const id = "online-" + s.key;
    setSongs((old) =>
      old.some((x) => x.id === id)
        ? old
        : [...old, { id, url, name: s.name, artist: s.artist, art: 3, length: 0, online: true }],
    );
    select(id);
    setQueue([id]);
    audio.src = url;
    audio.onloadedmetadata = () =>
      setSongs((old) => old.map((x) => (x.id === id ? { ...x, length: audio.duration } : x)));
    audio.play().catch((e) => {
      if (e.name !== "AbortError") warn("Playback unavailable");
    });
  }
  function next(n) {
    play(
      order[
        (order.indexOf(current) +
          (shuffle && order.length > 1
            ? 1 + Math.floor(Math.random() * (order.length - 1))
            : n) +
          order.length) %
          order.length
      ],
    );
  }
  audio.onended = () => next(1);
  audio.loop = repeat;
  function nav(p) {
    go(p);
    open("");
    search("");
    expand(false);
    scrollArea.current?.scrollTo(0, 0);
  }
  const toggle = () =>
    playing
      ? audio.pause()
      : audio.play().catch(() => warn("Playback unavailable"));
  const island = window.SangamIsland;
  const [islandOn, setIslandOn] = state(() => island?.active() ?? false);
  useEffect(() => {
    if (!island) return;
    const refresh = () => setIslandOn(island.active());
    window.addEventListener("islandchange", refresh);
    return () => window.removeEventListener("islandchange", refresh);
  }, [island]);
  useEffect(() => {
    island?.playback(track.name, track.artist, playing, track.art);
  }, [island, track, playing]);
  useEffect(() => {
    if (!island) return;
    function control({ detail }) {
      if (detail === "toggle") toggle();
      else if (detail === "previous") next(-1);
      else if (detail === "next") next(1);
    }
    window.addEventListener("islandcontrol", control);
    return () => window.removeEventListener("islandcontrol", control);
  }, [island, current, order, shuffle, playing, recent]);
  const heart = (id) =>
    icon(
      Heart,
      likes.includes(id) ? "Unlike" : "Like",
      () =>
        like(
          likes.includes(id) ? likes.filter((x) => x !== id) : [...likes, id],
        ),
      likes.includes(id),
    );
  const art = (i) => ({ backgroundImage: "url(./art" + i + ".svg)" });
  function rows(ids) {
    const valid = ids.filter((id) => index.has(id));
    return valid.length ? (
      valid.map((id, i) => {
        let s = index.get(id);
        return (
          <Pane as="article" key={id}>
            <button
              className="song"
              onClick={() =>
                id === current && playing ? toggle() : play(id, valid)
              }
            >
              <i style={art(s.art)} />
              <span
                className={
                  (current === id && playing ? "on " : "") +
                  (i < 10 && (page === "Library" || detail) ? "nameFade" : "")
                }
              >
                {i < 10 && (page === "Library" || detail) ? (
                  <Reveal text={s.name} />
                ) : (
                  s.name
                )}
                <small>{s.artist}</small>
              </span>
              {current === id && playing && <AudioLines />}
              <small>{time(s.length)}</small>
            </button>
            {heart(id)}
            {icon(
              current === id && playing ? Pause : Play,
              current === id && playing ? "Pause" : "Play " + s.name,
              () => (current === id && playing ? toggle() : play(id, valid)),
              false,
              "tiny",
            )}
          </Pane>
        );
      })
    ) : (
      <p>
        {detail === "Liked songs"
          ? "Tap a heart to save a song here."
          : "No songs found"}
      </p>
    );
  }
  let groups =
    tab === "Playlists"
      ? ["Liked songs", "Downloads", "On this device", ...mixes]
      : Array.from(
          new Set(songs.filter((s) => !s.online).map((s) => (tab === "Artists" ? s.artist : s.name))),
        );
  const needle = query.trim().toLowerCase();
  let filtered =
    page !== "Search" || !needle
      ? all
      : songs
          .filter((s) => !s.online && 
            [s.artist, s.name].join(" ").toLowerCase().includes(needle),
          )
          .map((s) => s.id);
  let content = !detail
    ? []
    : detail === "Recently played"
      ? recent
      : detail === "Liked songs"
        ? likes
        : detail === "Up next"
          ? order
          : mixes.includes(detail)
            ? lists[mixes.indexOf(detail)]
            : songs
                .filter((s) => [s.artist, s.name].includes(detail))
                .map((s) => s.id);
  const scrollArea = React.useRef(null);
  React.useLayoutEffect(() => {
    if (wide) window.scrollTo(0, 0);
    else scrollArea.current.scrollTop = 0;
  }, [page, detail, tab, wide]);
  React.useLayoutEffect(() => {
    if (wide) return;
    const viewport = window.visualViewport;
    const root = document.documentElement;
    function resize() {
      if (viewport && Math.abs(viewport.scale - 1) > 0.01) return;
      root.style.setProperty(
        "--visible-height",
        Math.floor(Math.min(innerHeight, viewport?.height ?? innerHeight)) +
          "px",
      );
    }
    resize();
    viewport?.addEventListener("resize", resize);
    window.addEventListener("resize", resize);
    return () => {
      viewport?.removeEventListener("resize", resize);
      window.removeEventListener("resize", resize);
      root.style.removeProperty("--visible-height");
    };
  }, [wide]);
  let P = playing ? Pause : Play;
  const navigation = (
    <GlassTabBar
      aria-label="Main sections"
      surface="liquid"
      blur={18}
      className="dock"
      style={{ "--tab-bar-accent": light ? "#5135c9" : "#d1c4ff" }}
      items={destinations}
      value={page}
      onValueChange={nav}
    />
  );
  return (
    <div className={light ? "light" : "dark"}>
      <header>
        <button className="brand" onClick={() => nav("Home")}>
          <img src="./icon.svg" />
          <b key={light ? "day" : "night"}>
            <Reveal text="संगम" />
            <em>
              <Reveal text="SANGAM" />
            </em>
          </b>
        </button>
        {wide && navigation}
        <div className="tools">
          {island && (
            <Pane
              className="islandButton"
              aria-label="Sangam Island"
              aria-pressed={islandOn}
              title="Sangam Island"
              onClick={() => island.settings()}
            >
              <RectangleHorizontal />
            </Pane>
          )}
          <Pane
            aria-label="Import music"
            title="Import music"
            onClick={() => document.querySelector("#files").click()}
          >
            <Plus />
          </Pane>
          <input
            hidden
            id="files"
            type="file"
            multiple
            accept="audio/*"
            onChange={(e) => {
              for (let f of e.target.files) keep(f);
              e.target.value = "";
              nav("Search");
            }}
          />
          {icon(light ? Moon : Sun, "Switch theme", () => theme(!light))}
        </div>
      </header>
      <main ref={scrollArea}>
        <section>
          {detail ? (
            <>
              <Pane className="back" onClick={() => open("")}>
                <ArrowLeft />
                {page}
              </Pane>
              <h1>{detail}</h1>
              {content.some((id) => index.has(id)) && (
                <div className="batch">
                  {["Play", "Shuffle"].map((name, i) => (
                    <Pane
                      key={name}
                      onClick={() => {
                        const q = content.filter((id) => index.has(id));
                        mix(!!i);
                        play(
                          q[i ? Math.floor(Math.random() * q.length) : 0],
                          q,
                        );
                      }}
                    >
                      {i ? <Shuffle /> : <Play fill="currentColor" />}
                      {name}
                    </Pane>
                  ))}
                </div>
              )}
              {rows(content)}
            </>
          ) : page === "Home" ? (
            <>
              <h1>Namaste</h1>
              <div className="gridMix">
                {mixes.map((m, i) => (
                  <div className="mix" key={m} style={art(i)}>
                    <button
                      className="browse"
                      aria-label={m}
                      onClick={() => open(m)}
                    >
                      <Pane as="strong" className="caption">
                        {m}
                      </Pane>
                    </button>
                    <Pane
                      className="orb"
                      aria-label={"Play " + m}
                      onClick={() => {
                        mix(false);
                        play(lists[i][0], lists[i]);
                      }}
                    >
                      <Play fill="white" />
                    </Pane>
                  </div>
                ))}
              </div>
              <div className="between">
                <h2>Haal hi mein suna</h2>
                <Pane className="on" onClick={() => open("Recently played")}>
                  View all <ChevronRight />
                </Pane>
              </div>
              {rows(recent.slice(0, 3))}
            </>
          ) : page === "Search" ? (
            <>
              <h1>Search</h1>
              <GlassInput
                className="w-full finder"
                inputClassName="search"
                start={<Search />}
                enterKeyHint="search"
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.currentTarget.blur();
                }}
                aria-label="Search music"
                placeholder="Search songs or artists"
                value={query}
                onValueChange={search}
                clearLabel="Clear search"
              />
              {rows(filtered)}
              <Online query={query} save={keep} play={stream} />
            </>
          ) : (
            <>
              <h1>Library</h1>
              <GlassTabs
                className="filters"
                aria-label="Library view"
                value={tab}
                onValueChange={filter}
                highlightClassName="bg-violet-600"
                options={filters}
              />
              {groups.map((g, i) => (
                <Pane key={g} className="song" onClick={() => open(g)}>
                  <i style={art((i + 4) % 5)} />
                  <span key={tab + g} className={i < 10 ? "nameFade" : ""}>
                    {i < 10 ? <Reveal text={g} /> : g}
                  </span>
                  <ChevronRight />
                </Pane>
              ))}
            </>
          )}
        </section>
        {(wide || full) && (
          <Pane as="aside" className={full ? "full" : ""}>
            <div className="between">
              <Pane
                aria-label="Close player"
                className="mobile"
                onClick={() => expand(false)}
              >
                <ChevronDown />
              </Pane>
              <h2>Now playing</h2>
              {icon(ListMusic, "Queue", () => {
                expand(false);
                open("Up next");
              })}
            </div>
            <div className={playing ? "record spinning" : "record"}>
              <i style={art(track.art)} />
            </div>
            <div className="between">
              <h2 key={current} className="nameFade">
                <Reveal text={track.name} />
                <small>{track.artist}</small>
              </h2>
              {heart(current)}
            </div>
            <Progress light={light} />
            <div className="controls">
              {icon(Shuffle, "Shuffle", () => mix(!shuffle), shuffle)}
              {icon(SkipBack, "Previous", () => next(-1))}
              <Pane
                aria-label={playing ? "Pause" : "Play"}
                className="primary"
                onClick={toggle}
              >
                <P fill="currentColor" />
              </Pane>
              {icon(SkipForward, "Next", () => next(1))}
              {icon(Repeat, "Repeat", () => loop(!repeat), repeat)}
            </div>
            <Pane as="div" className="volume">
              {icon(volume ? Volume2 : VolumeX, "Mute", () =>
                vol((audio.volume = volume ? 0 : 1)),
              )}
              <Fader
                light={light}
                label="Volume"
                value={volume}
                change={(v) => vol((audio.volume = v))}
              />
            </Pane>
          </Pane>
        )}
      </main>
      {!wide && (
        <div className="bottomControls">
          <Pane as="footer">
            <button className="song" onClick={() => expand(true)}>
              <i style={art(track.art)} />
              <span key={current} className="nameFade">
                <Reveal text={track.name} />
                <small>{track.artist}</small>
              </span>
            </button>
            {heart(current)}
            <Pane onClick={toggle}>
              <P fill="currentColor" />
            </Pane>
            {icon(SkipForward, "Next", () => next(1))}
          </Pane>
          {navigation}
        </div>
      )}
      {error && (
        <Pane className="error" onClick={() => warn("")}>
          {error} ×
        </Pane>
      )}
    </div>
  );
}
createRoot(document.querySelector("#root")).render(<App />);
