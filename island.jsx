import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { GlassCard } from "./glass/glass-card";
import { GlassButton } from "./glass/glass-button";
import { Play, Pause, SkipBack, SkipForward, X } from "lucide-react";
import "./island.css";

const command = (name) => window.IslandControls?.command(name);
function Wave() {
  return (
    <span aria-hidden="true" className="wave">
      {[0, 1, 2, 3, 4].map((n) => (
        <i key={n} style={{ animationDelay: -n * 0.15 + "s" }} />
      ))}
    </span>
  );
}
function Key({ label, action, children, primary = false }) {
  return (
    <GlassButton
      className={"key " + (primary ? "violet" : "")}
      surface="liquid"
      material={primary ? "tinted" : "clear"}
      aria-label={label}
      onClick={() => command(action)}
    >
      {children}
    </GlassButton>
  );
}
function Island() {
  const [song, setSong] = useState(null);
  useEffect(() => {
    window.updateSong = (name, artist, playing, art) =>
      setSong({ name, artist, playing, art });
    command("load");
    return () => {
      delete window.updateSong;
    };
  }, []);
  const loaded = !!song;
  useEffect(() => {
    if (!loaded) return;
    command("ready");
  }, [loaded]);
  if (!song) return null;
  const { name, artist, playing, art } = song;
  return (
    <div
      className={playing ? "playing" : "paused"}
      style={{
        "--art":
          "url(" + new URL("./art" + art + ".svg", document.baseURI).href + ")",
      }}
    >
      <div className="smallCase">
        <GlassButton
          surface="liquid"
          className="mini"
          aria-label={"Open Sangam Island, " + name}
          onClick={() => command("open")}
        >
          <span className="miniRow">
            <span className="vinyl" />
            <Wave />
          </span>
        </GlassButton>
      </div>
      <div className="largeCase">
        <GlassCard
          className="panel rounded-[30px]"
          surface="liquid"
          tint={0.27}
          blur={12}
        >
          <div className="info">
            <button
              aria-label="Collapse Sangam Island"
              className="metadata"
              onClick={() => command("collapse")}
            >
              <span className="cover" />
              <span className="copy">
                <b key={name}>{name}</b>
                <span key={artist}>{artist}</span>
              </span>
              <Wave />
            </button>
            <button
              aria-label="Hide Sangam Island"
              className="close"
              onClick={() => command("hide")}
            >
              <X size={17} />
            </button>
          </div>
          <div className="transport">
            <Key label="Previous" action="previous">
              <SkipBack fill="currentColor" />
            </Key>
            <Key label={playing ? "Pause" : "Play"} action="toggle" primary>
              {playing ? (
                <Pause fill="currentColor" />
              ) : (
                <Play fill="currentColor" />
              )}
            </Key>
            <Key label="Next" action="next">
              <SkipForward fill="currentColor" />
            </Key>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")).render(<Island />);
