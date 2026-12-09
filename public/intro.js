/*
 * RAYS PROTECTOR INTRO
 * Easy music settings: edit the two constants below.
 * Use a direct audio file URL (for example an .mp3 file you own/have permission to use).
 */
const INTRO_MUSIC_URL = ""; // Paste your audio file URL here. Leave empty for no music.
const INTRO_MUSIC_VOLUME = 0.25; // 0.0 to 1.0

(() => {
  const start = () => {
    if (document.getElementById("rays-intro")) return;

    const overlay = document.createElement("section");
    overlay.id = "rays-intro";
    overlay.setAttribute("aria-label", "RAYS PROTECTOR welcome screen");
    overlay.innerHTML = `
      <div class="rays-intro-card">
        <p class="rays-intro-kicker">WELCOME TO</p>
        <h1 class="rays-intro-title">RAYS PROTECTOR</h1>
        <p class="rays-intro-subtitle">LUA SOURCE PROTECTION</p>
        <button id="rays-enter" type="button">ENTER SITE</button>
        <p class="rays-intro-foot">CLICK TO CONTINUE</p>
      </div>
    `;
    document.body.appendChild(overlay);

    let audio = null;
    const enter = overlay.querySelector("#rays-enter");

    enter.addEventListener("click", async () => {
      if (INTRO_MUSIC_URL) {
        try {
          if (!audio) {
            audio = new Audio(INTRO_MUSIC_URL);
            audio.loop = true;
            audio.volume = Math.max(0, Math.min(1, INTRO_MUSIC_VOLUME));
          }
          await audio.play();
        } catch (error) {
          console.warn("Intro music could not be played:", error);
        }
      }

      overlay.classList.add("rays-hidden");
      window.setTimeout(() => overlay.remove(), 700);
    }, { once: true });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
