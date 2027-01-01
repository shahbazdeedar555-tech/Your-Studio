
/* =====================================
   YOUR STUDIO - MANUAL STUDIO
   First Experimental Sound Engine
===================================== */

let audioContext = null;
let playing = false;
let timer = null;
let beat = 0;

const tempoInput = document.getElementById("tempo");
const tempoValue = document.getElementById("tempoValue");
const playButton = document.getElementById("playMusic");
const stopButton = document.getElementById("stopMusic");
const statusBox = document.getElementById("musicStatus");

// Tempo display
tempoInput.addEventListener("input", function () {
    tempoValue.textContent = this.value + " BPM";
});

// Musical keys
const keys = {
    C: 0,
    D: 2,
    E: 4,
    F: 5,
    G: 7,
    A: 9,
    B: 11
};

// Musical scales
const scales = {
    major: [0, 2, 4, 5, 7, 9, 11],
    minor: [0, 2, 3, 5, 7, 8, 10],
    harmonic: [0, 2, 3, 5, 7, 8, 11],
    pentatonic: [0, 2, 4, 7, 9]
};

// Basic rhythm patterns
const rhythmPatterns = {
    keharwa: [1, 0, 1, 0, 1, 0, 1, 0],
    dadra: [1, 0, 1, 1, 0, 1],
    teentaal: [
        1, 0, 0, 1,
        0, 0, 1, 0,
        1, 0, 0, 1,
        0, 0, 1, 0
    ]
};

// Selected instruments
function getSelectedInstruments() {
    return Array.from(
        document.querySelectorAll(
            ".manual-instruments input:checked"
        )
    ).map(item => item.value);
}

// Calculate musical frequency
function noteFrequency(semitone) {

    const selectedKey =
        document.getElementById("musicKey").value;

    const root = 261.63 * Math.pow(
        2,
        keys[selectedKey] / 12
    );

    return root * Math.pow(2, semitone / 12);
}

// Play a musical tone
function playTone(frequency, duration, type, volume) {

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = type;
    oscillator.frequency.value = frequency;

    gain.gain.setValueAtTime(
        volume,
        audioContext.currentTime
    );

    gain.gain.exponentialRampToValueAtTime(
        0.001,
        audioContext.currentTime + duration
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(
        audioContext.currentTime + duration
    );
}

// Basic drum sound
function playDrum() {

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = "sine";

    oscillator.frequency.setValueAtTime(
        150,
        audioContext.currentTime
    );

    oscillator.frequency.exponentialRampToValueAtTime(
        45,
        audioContext.currentTime + 0.15
    );

    gain.gain.setValueAtTime(
        0.8,
        audioContext.currentTime
    );

    gain.gain.exponentialRampToValueAtTime(
        0.001,
        audioContext.currentTime + 0.2
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(
        audioContext.currentTime + 0.2
    );
}

// Basic snare sound
function playSnare() {

    const buffer = audioContext.createBuffer(
        1,
        audioContext.sampleRate * 0.15,
        audioContext.sampleRate
    );

    const data = buffer.getChannelData(0);

    for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
    }

    const source = audioContext.createBufferSource();
    const gain = audioContext.createGain();

    source.buffer = buffer;
    gain.gain.value = 0.18;

    source.connect(gain);
    gain.connect(audioContext.destination);

    source.start();
}

// Basic tabla-like tones
function playTabla() {

    const frequencies = [180, 220, 270];
    const frequency = frequencies[beat % 3];

    playTone(
        frequency,
        0.12,
        "sine",
        0.25
    );
}

// Play selected instruments
function playInstruments() {

    const selected = getSelectedInstruments();

    const scaleName =
        document.getElementById("scale").value;

    const notes = scales[scaleName];

    const note = notes[beat % notes.length];

    selected.forEach(function (instrument) {

        switch (instrument) {

            case "drums":

                if (beat % 4 === 0) {
                    playDrum();
                } else if (beat % 4 === 2) {
                    playSnare();
                }

                break;

            case "tabla":
                playTabla();
                break;

            case "piano":
                playTone(
                    noteFrequency(note + 12),
                    0.35,
                    "triangle",
                    0.18
                );
                break;

            case "guitar":
                playTone(
                    noteFrequency(note + 12),
                    0.22,
                    "triangle",
                    0.12
                );
                break;

            case "flute":
                playTone(
                    noteFrequency(note + 24),
                    0.4,
                    "sine",
                    0.10
                );
                break;

            case "strings":
                playTone(
                    noteFrequency(note + 12),
                    0.5,
                    "sawtooth",
                    0.045
                );
                break;

            case "harmonium":
                playTone(
                    noteFrequency(note + 12),
                    0.3,
                    "square",
                    0.045
                );
                break;

            case "bass":
                playTone(
                    noteFrequency(note - 12),
                    0.35,
                    "triangle",
                    0.16
                );
                break;
        }

    });
}

// Main beat loop
function nextBeat() {

    if (!playing) return;

    const rhythm =
        document.getElementById("rhythm").value;

    const pattern = rhythmPatterns[rhythm];

    if (pattern[beat % pattern.length]) {
        playInstruments();
    }

    beat++;

    const bpm = Number(tempoInput.value);
    const interval = 60000 / bpm;

    timer = setTimeout(nextBeat, interval);
}

// Start music
playButton.addEventListener("click", async function () {

    if (playing) return;

    if (!audioContext) {

        const AudioContextClass =
            window.AudioContext ||
            window.webkitAudioContext;

        if (!AudioContextClass) {

            statusBox.textContent =
                "Your browser does not support Web Audio.";

            return;
        }

        audioContext = new AudioContextClass();
    }

    if (audioContext.state === "suspended") {
        await audioContext.resume();
    }

    if (getSelectedInstruments().length === 0) {

        statusBox.textContent =
            "Please select at least one instrument.";

        return;
    }

    playing = true;
    beat = 0;

    statusBox.textContent =
        "🎵 Music is playing!";

    nextBeat();

});

// Stop music
stopButton.addEventListener("click", function () {

    playing = false;

    clearTimeout(timer);

    statusBox.textContent =
        "Music stopped. Ready for another session.";

});

// Stop when leaving the page
window.addEventListener("pagehide", function () {

    playing = false;

    clearTimeout(timer);

    if (audioContext) {
        audioContext.close();
    }

});

console.log("YOUR STUDIO Manual Studio is ready!");
