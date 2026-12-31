// A scripted talk with Cheppandi. The real app uses the Gemini Live API. This one needs no key and no microphone.

const MOVIES = ["The Big Wedding", "OG", "River Train", "Grandpa's Village"];
const START = "start";
const LIST = "list";
const YOUTUBE = "youtube";
const SONGS = "songs";
const NOTHING = "nothing";
const PLAY_DELAY_MS = 1900;

const playMovie = (number) => ({ play: number });
const say = (te, en, next) => ({ te, en, next });

const STEPS = {
  [START]: {
    line: say("చెప్పండి, సినిమా పెట్టమంటారా?", "Tell me, shall I play a movie?"),
    replies: [
      say("అవును, ఏమున్నాయి?", "Yes, what is there?", LIST),
      say("OG మూవీ పెట్టు", "Play the OG movie", playMovie(2)),
      say("వద్దు", "No", YOUTUBE),
    ],
  },
  [LIST]: {
    line: say(`${MOVIES.join(", ")} ఉన్నాయి. ఏది పెట్టమంటారు?`, "There are four movies. Which one shall I play?"),
    replies: [
      say("OG మూవీ పెట్టు", "Play the OG movie", playMovie(2)),
      say("రైలు సినిమా పెట్టు", "Play the train movie", playMovie(3)),
      say("తాతయ్య సినిమా పెట్టు", "Play the grandpa movie", playMovie(4)),
    ],
  },
  [YOUTUBE]: {
    line: say("యూట్యూబ్ పెట్టమంటారా?", "Shall I open YouTube?"),
    replies: [
      say("పాత పాటలు పెట్టు", "Play old songs", SONGS),
      say("ఏమీ వద్దు", "I want nothing", NOTHING),
    ],
  },
  [SONGS]: { line: say("సరే, పాత పాటలు పెడుతున్నాను.", "Okay, I am playing old songs."), replies: [] },
  [NOTHING]: { line: say("సరే అండి.", "Okay."), replies: [] },
};

const TEMPLATE = `
  <h2>Talk to Cheppandi</h2>
  <div class="tv" data-state="listening">
    <div class="tv-talk">
      <span class="orb" aria-hidden="true"></span>
      <div aria-live="polite"><p class="line" lang="te"></p><p class="meaning"></p></div>
      <div class="movies">${MOVIES.map((name, i) => `<button type="button" data-movie="${i + 1}"><img src="pictures/movie-${i + 1}.webp" alt=""><span>${i + 1}. ${name}</span></button>`).join("")}</div>
    </div>
    <div class="tv-film" hidden><img alt=""><p></p></div>
  </div>
  <p class="you">You say:</p>
  <div class="replies"></div>
  <p class="note">This is a scripted demo. The pictures are samples, not scenes from real films. The real app listens, and uses your own Gemini key.
  <a href="https://github.com/dineshkrishna9999/cheppandi">See Cheppandi</a> <button type="button" class="voice" aria-pressed="false" hidden>Turn the voice on</button></p>`;

function teluguVoice() {
  return globalThis.speechSynthesis?.getVoices().find((voice) => voice.lang.toLowerCase().startsWith("te"));
}

/** Puts the TV in the panel. Returns a function that stops it. */
export function openTv(body) {
  body.innerHTML = TEMPLATE;
  const find = (selector) => body.querySelector(selector);
  const tv = find(".tv"), film = find(".tv-film"), talk = find(".tv-talk"), replies = find(".replies"), voiceButton = find(".voice");
  let voiceOn = false;
  let timer;

  function speak(text) {
    globalThis.speechSynthesis?.cancel();
    const voice = teluguVoice();
    if (!voiceOn || !voice) return;
    const words = new SpeechSynthesisUtterance(text);
    words.voice = voice;
    words.lang = voice.lang;
    speechSynthesis.speak(words);
  }

  function show(line, options) {
    find(".line").textContent = line.te;
    find(".meaning").textContent = line.en;
    speak(line.te);
    replies.replaceChildren(...options.map((option) => {
      const button = document.createElement("button");
      button.type = "button";
      const te = document.createElement("span");
      te.lang = "te";
      te.textContent = option.te;
      const en = document.createElement("small");
      en.textContent = option.en;
      button.append(te, en);
      button.addEventListener("click", () => go(option.next));
      return button;
    }));
    find(".you").hidden = options.length === 0;
  }

  function offerRestart() {
    const again = document.createElement("button");
    again.type = "button";
    again.textContent = "Start again";
    again.addEventListener("click", () => go(START));
    replies.replaceChildren(again);
    again.focus();
  }

  function play(number) {
    const name = MOVIES[number - 1];
    show(say(`సరే, ${name} పెడుతున్నాను.`, `Okay, I am playing ${name}.`), []);
    tv.dataset.state = "speaking";
    body.querySelector(`[data-movie="${number}"]`).classList.add("chosen");
    timer = setTimeout(() => {
      find(".tv-film img").src = `pictures/movie-${number}.webp`;
      find(".tv-film p").textContent = name;
      talk.hidden = true;
      film.hidden = false;
      offerRestart();
    }, PLAY_DELAY_MS);
  }

  function go(next) {
    clearTimeout(timer);
    body.querySelectorAll(".chosen").forEach((card) => card.classList.remove("chosen"));
    talk.hidden = false;
    film.hidden = true;
    tv.dataset.state = "listening";
    if (next.play) return play(next.play);
    const step = STEPS[next];
    show(step.line, step.replies);
    if (step.replies.length === 0) offerRestart();
    else if (next !== START) replies.firstElementChild.focus();
  }

  body.querySelectorAll("[data-movie]").forEach((card) => card.addEventListener("click", () => go(playMovie(Number(card.dataset.movie)))));

  const offerVoice = () => { voiceButton.hidden = !teluguVoice(); };
  offerVoice();
  globalThis.speechSynthesis?.addEventListener?.("voiceschanged", offerVoice);
  voiceButton.addEventListener("click", () => {
    voiceOn = !voiceOn;
    voiceButton.setAttribute("aria-pressed", String(voiceOn));
    voiceButton.textContent = voiceOn ? "Turn the voice off" : "Turn the voice on";
    speak(find(".line").textContent);
  });

  go(START);
  return () => {
    clearTimeout(timer);
    globalThis.speechSynthesis?.cancel();
    globalThis.speechSynthesis?.removeEventListener?.("voiceschanged", offerVoice);
  };
}
