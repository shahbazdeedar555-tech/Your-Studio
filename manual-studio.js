
/* ==========================================
   YOUR STUDIO - MANUAL STUDIO
   Experimental Sound Engine
   Balochi Leva: Slow, Normal & Fast
========================================== */

let audioContext = null;
let playing = false;
let timer = null;
let beat = 0;

const tempoInput = document.getElementById("tempo");
const tempoValue = document.getElementById("tempoValue");
const playButton = document.getElementById("playMusic");
const stopButton = document.getElementById("stopMusic");
const statusBox = document.getElementById("musicStatus");
const rhythmInput = document.getElementById("rhythm");

// ==========================================
// TEMPO CONTROL
// ==========================================

tempoInput.addEventListener("input", function () {
    tempoValue.textContent = this.value + " BPM";
});

// Automatic tempo for Balochi Leva
const levaTempos = {
    "leva-slow": 80,
    "leva-normal": 110,
    "leva-fast": 140
};

rhythmInput.addEventListener("change", function () {

    const selectedRhythm = this.value;

    if (levaTempos[selectedRhythm]) {

        tempoInput.value = levaTempos[selectedRhythm];

        tempoValue.textContent =
            levaTempos[selectedRhythm] + " BPM";

        statusBox.textContent =
            "Balochi Leva selected: " +
            selectedRhythm.replace("leva-", "") +
            " style.";

    }

});

// ==========================================
// MUSICAL KEYS
// ==========================================

const keys = {
    C: 0,
    D: 2,
    E: 4,
    F: 5,
    G: 7,
    A: 9,
    B: 11
};

// ==========================================
// MUSICAL SCALES
// ==========================================

const scales = {

    major: [
        0, 2, 4, 5, 7, 9, 11
    ],

    minor: [
        0, 2, 3, 5, 7, 8, 10
    ],

    harmonic: [
        0, 2, 3, 5, 7, 8, 11
    ],

    pentatonic: [
        0, 2, 4, 7, 9
    ]

};

// ==========================================
// RHYTHM PATTERNS
// ==========================================

const rhythmPatterns = {

    // Keharwa - 8 beats
    keharwa: [
        1, 0, 1, 0,
        1, 0, 1, 0
    ],

    // Dadra - 6 beats
    dadra: [
        1, 0, 1,
        1, 0, 1
    ],

    // Teentaal - 16 beats
    teentaal: [
        1, 0, 0, 1,
        0, 0, 1, 0,
        1, 0, 0, 1,
        0, 0, 1, 0
    ],

    // Balochi Leva - Slow
    "leva-slow": [
        1, 0, 1, 1,
        0, 1, 1, 0
    ],

    // Balochi Leva - Normal
    "leva-normal": [
        1, 1, 0, 1,
        1, 0, 1, 1
    ],

    // Balochi Leva - Fast
    "leva-fast": [
        1, 1, 1, 0,
        1, 1, 0, 1
    ]

};

// ==========================================
// SELECTED INSTRUMENTS
// ==========================================

function getSelectedInstruments() {

    return Array.from(
        document.querySelectorAll(
            ".manual-instruments input:checked"
        )
    ).map(item => item.value);

}

// ==========================================
// NOTE FREQUENCY
// ==========================================

function noteFrequency(semitone) {

    const selectedKey =
        document.getElementById("musicKey").value;

    const root = 261.63 * Math.pow(
        2,
        keys[selectedKey] / 12
    );

    return root * Math.pow(2, semitone / 12);

}

// ==========================================
// PLAY MUSICAL TONE
// ==========================================

function playTone(
    frequency,
    duration,
    type,
    volume
) {

    const oscillator =
        audioContext.createOscillator();

    const gain =
        audioContext.createGain();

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

// ==========================================
// BASIC DRUM SOUND
// ==========================================

function playDrum() {

    const oscillator =
        audioContext.createOscillator();

    const gain =
        audioContext.createGain();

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

// ==========================================
// BASIC SNARE SOUND
// ==========================================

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

    const source =
        audioContext.createBufferSource();

    const gain =
        audioContext.createGain();

    source.buffer = buffer;

    gain.gain.value = 0.18;

    source.connect(gain);

    gain.connect(audioContext.destination);

    source.start();

}

// ==========================================
// BASIC TABLA-LIKE TONES
// ==========================================

function playTabla() {

    const frequencies = [
        180, 220, 270
    ];

    const frequency =
        frequencies[beat % 3];

    playTone(
        frequency,
        0.12,
        "sine",
        0.25
    );

}

// ==========================================
// PLAY SELECTED INSTRUMENTS
// ==========================================

function playInstruments() {

    const selected =
        getSelectedInstruments();

    const scaleName =
        document.getElementById("scale").value;

    const notes = scales[scaleName];

    const note =
        notes[beat % notes.length];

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

// ==========================================
// MAIN BEAT LOOP
// ==========================================

function nextBeat() {

    if (!playing) return;

    const rhythm = rhythmInput.value;

    const pattern = rhythmPatterns[rhythm];

    if (!pattern) {

        statusBox.textContent =
            "Please select a valid rhythm.";

        playing = false;

        return;

    }

    if (pattern[beat % pattern.length]) {

        playInstruments();

    }

    beat++;

    const bpm = Number(tempoInput.value);

    const interval = 60000 / bpm;

    timer = setTimeout(
        nextBeat,
        interval
    );

}

// ==========================================
// START MUSIC
// ==========================================

playButton.addEventListener(
    "click",
    async function () {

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

            audioContext =
                new AudioContextClass();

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

    }
);

// ==========================================
// STOP MUSIC
// ==========================================

stopButton.addEventListener(
    "click",
    function () {

        playing = false;

        clearTimeout(timer);

        statusBox.textContent =
            "Music stopped. Ready for another session.";

    }
);

// ==========================================
// CLEAN UP WHEN LEAVING PAGE
// ==========================================

window.addEventListener(
    "pagehide",
    function () {

        playing = false;

        clearTimeout(timer);

        if (audioContext) {

            audioContext.close();

        }

    }
);

console.log(
    "YOUR STUDIO Manual Studio is ready!"
);
