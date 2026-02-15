import { useState, useEffect, useRef, useCallback } from "react";
// Import the WASM module
import init, { PomodoroTimer } from "../../core/pkg/pomli_core";

// FreeSound API states (moved here for clarity as they are not part of WASM core)
const API_KEY = "hjApKKrrmSxKTXjHHBpONe6yhEilzVhD7W4IcScO"; // Hardcoded API Key

function App() {
  const [timerWasm, setTimerWasm] = useState<PomodoroTimer | null>(null);
  const [time, setTime] = useState(25 * 60); // Initial display time
  const [isRunning, setIsRunning] = useState(false);
  const intervalIdRef = useRef<number | null>(null);

  // FreeSound API states (now local to App.tsx)
  const [query, setQuery] = useState("rain");
  const [searchResults, setSearchResults] = useState<any[]>([]); // Array of sound objects
  const [isLoading, setIsLoading] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentPlayingId, setCurrentPlayingId] = useState<number | null>(null);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [autoSearchTriggered, setAutoSearchTriggered] = useState(false); // To ensure search runs only once

  // Initialize WASM
  useEffect(() => {
    init()
      .then(() => {
        const timer = new PomodoroTimer();
        setTimerWasm(timer);
        setTime(timer.get_seconds()); // Set initial time from WASM
      })
      .catch((e) => console.error("Failed to initialize WASM:", e));
  }, []);

  // Timer Logic using WASM
  useEffect(() => {
    if (!timerWasm) return;

    if (isRunning) {
      intervalIdRef.current = window.setInterval(() => {
        timerWasm.tick(); // Let WASM core handle the tick
        const newTime = timerWasm.get_seconds();
        setTime(newTime); // Update React state from WASM
        if (newTime === 0 && timerWasm.is_running()) {
          // Timer finished in WASM
          setIsRunning(false);
          if (intervalIdRef.current) {
            window.clearInterval(intervalIdRef.current);
          }
          // TODO: Play alarm sound (handled in JS for now)
        }
      }, 1000);
    } else {
      if (intervalIdRef.current) {
        window.clearInterval(intervalIdRef.current);
      }
    }

    return () => {
      if (intervalIdRef.current) {
        window.clearInterval(intervalIdRef.current);
      }
    };
  }, [isRunning, timerWasm]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const toggleTimer = () => {
    if (!timerWasm) return;

    if (isRunning) {
      timerWasm.pause();
    } else {
      timerWasm.start();
      // Start audio if not playing when timer starts
      if (audioRef.current && !isAudioPlaying && currentPlayingId !== null) {
        audioRef.current.loop = true;
        audioRef.current
          .play()
          .then(() => setIsAudioPlaying(true))
          .catch((e) => console.error("Audio play failed:", e));
      }
    }
    setIsRunning(!isRunning);
  };

  const resetTimer = () => {
    if (!timerWasm) return;

    timerWasm.reset();
    setIsRunning(false);
    setTime(timerWasm.get_seconds()); // Get reset time from WASM
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setIsAudioPlaying(false);
    }
  };

  // FreeSound API Logic
  const searchSounds = useCallback(async () => {
    if (!API_KEY || !query) {
      return;
    }
    setIsLoading(true);
    try {
      const url = `https://freesound.org/apiv2/search/text/?query=${query}&fields=id,name,previews&token=${API_KEY}`;
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`API Error: ${response.status}`);
      }
      const data = await response.json();
      setSearchResults(data.results);

      // Automatically select and prepare the first sound
      if (data.results.length > 0) {
        const firstSound = data.results[0];
        setCurrentPlayingId(firstSound.id);
        if (audioRef.current) {
          audioRef.current.src = firstSound.previews["preview-hq-mp3"];
        } else {
          audioRef.current = new Audio(firstSound.previews["preview-hq-mp3"]);
        }
      } else {
        setCurrentPlayingId(null);
        if (audioRef.current) {
          audioRef.current.src = "";
        }
      }
    } catch (error) {
      console.error("Network or API error:", error);
    } finally {
      setIsLoading(false);
    }
  }, [API_KEY, query]);

  useEffect(() => {
    if (!autoSearchTriggered && query) {
      searchSounds();
      setAutoSearchTriggered(true);
    }
  }, [autoSearchTriggered, query, searchSounds]);

  const toggleManualAudio = () => {
    if (!audioRef.current || currentPlayingId === null) return;

    if (isAudioPlaying) {
      audioRef.current.pause();
      setIsAudioPlaying(false);
    } else {
      audioRef.current.loop = true;
      audioRef.current
        .play()
        .then(() => setIsAudioPlaying(true))
        .catch((e) => console.error("Audio play failed:", e));
    }
  };

  return (
    <div className="min-h-screen bg-black text-gray-300 flex flex-col items-center justify-center font-mono selection:bg-gray-800">
      {/* Minimal Timer Display */}
      <div className="relative z-10 flex flex-col items-center">
        <div className="text-[12rem] leading-none font-bold text-white tracking-tighter select-none">
          {formatTime(time)}
        </div>

        <div className="mt-8 flex space-x-12">
          <button
            className="text-xl text-gray-500 hover:text-white transition-colors uppercase tracking-widest cursor-pointer"
            onClick={toggleTimer}
          >
            {isRunning ? "[ PAUSE ]" : "[ START ]"}
          </button>

          <button
            className="text-xl text-gray-500 hover:text-white transition-colors uppercase tracking-widest cursor-pointer"
            onClick={resetTimer}
          >
            "[ RESET ]"
          </button>
        </div>
      </div>

      {/* Footer / Sound Info (Hidden/Minimal) */}
      <div className="fixed bottom-8 left-0 right-0 flex flex-col items-center opacity-40 hover:opacity-100 transition-opacity duration-500">
        <div
          className="text-sm text-center cursor-pointer mb-2"
          onClick={toggleManualAudio}
        >
          {(() => {
            if (currentPlayingId !== null && searchResults.length > 0) {
              const sound = searchResults.find(
                (s) => s.id === currentPlayingId,
              );
              if (sound) {
                const status = isAudioPlaying ? "Playing" : "Ready";
                return (
                  <span>
                    Ambience:{" "}
                    <span className="text-white border-b border-gray-700">
                      {sound.name}
                    </span>
                    <span className="text-xs ml-2 text-gray-500">
                      [{status}]
                    </span>
                  </span>
                );
              }
            }
            return <span>Ambience: Loading...</span>;
          })()}
        </div>

        {/* Hidden Search (Hover to see) */}
        <div className="flex items-center space-x-2">
          <input
            type="text"
            className="bg-transparent border-b border-gray-700 focus:border-white text-center w-32 focus:outline-none text-xs text-gray-500 focus:text-white transition-colors"
            placeholder="Change sound..."
            onChange={(e) => setQuery(e.target.value)}
            value={query}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                searchSounds();
              }
            }}
          />
        </div>
      </div>
    </div>
  );
}

export default App;
