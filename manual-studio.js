
/* ==========================================
   YOUR STUDIO - MANUAL STUDIO
   Natural Sampled Grand Piano
   Steinway Samples + Subtle Studio Reverb
   MIDI Soundfonts + Drums
   Individual Instrument Volume Controls
========================================== */

let audioContext = null;
let playing = false;
let timer = null;
let beat = 0;

let piano = null;
let pianoReverb = null;
let drumMachine = null;

const loadedInstruments = {};
let smplr = null;

const tempoInput = document.getElementById("tempo");
const tempoValue = document.getElementById("tempoValue");
const playButton = document.getElementById("playMusic");
const stopButton = document.getElementById("stopMusic");
const statusBox = document.getElementById("musicStatus");
const rhythmInput = document.getElementById("rhythm");

// ==========================================
// VOLUME CONTROLS
// ==========================================

const volumeControls = {
    piano: "pianoVolume",
    guitar: "guitarVolume",
    flute: "fluteVolume",
    strings: "stringsVolume",
    harmonium: "harmoniumVolume",
    bass: "bassVolume",
    tabla: "tablaVolume",
    drums: "drumsVolume"
};

function getVolume(name) {
    const slider = document.getElementById(
        volumeControls[name]
    );

    return slider ? Number(slider.value) : 85;
}

function applyVolume(name, instrument) {
    if (!instrument || !instrument.output) return;

    instrument.output.volume = getVolume(name);
}

function setupVolumeControls() {
    Object.entries(volumeControls).forEach(
        ([name, sliderId]) => {

            const slider = document.getElementById(sliderId);

            const display = document.getElementById(
                sliderId + "Value"
            );

            if (!slider) return;

            if (display) {
                display.textContent = slider.value;
            }

            slider.addEventListener("input", function () {

                const value = Number(this.value);

                if (display) {
                    display.textContent = value;
                }

                const instrument =
                    name === "piano" ? piano :
                    name === "drums" ? drumMachine :
                    loadedInstruments[name];

                applyVolume(name, instrument);
            });
        }
    );
}

setupVolumeControls();

// ==========================================
// MUSICAL KEYS
// ==========================================

const keyValues = {
    C: 0,
    D: 2,
    E: 4,
    F: 5,
    G: 7,
    A: 9,
    B: 11
};

const scales = {
    major: [0, 2, 4, 5, 7, 9, 11],
    minor: [0, 2, 3, 5, 7, 8, 10],
    harmonic: [0, 2, 3, 5, 7, 8, 11],
    pentatonic: [0, 2, 4, 7, 9]
};

// ==========================================
// RHYTHM PATTERNS
// ==========================================

const rhythmPatterns = {
    keharwa: [1, 0, 1, 0, 1, 0, 1, 0],

    dadra: [1, 0, 1, 1, 0, 1],

    teentaal: [
        1, 0, 0, 1, 0, 0, 1, 0,
        1, 0, 0, 1, 0, 0, 1, 0
    ],

    "leva-slow": [1, 0, 1, 1, 0, 1, 1, 0],

    "leva-normal": [1, 1, 0, 1, 1, 0, 1, 1],

    "leva-fast": [1, 1, 1, 0, 1, 1, 0, 1]
};

const levaTempos = {
    "leva-slow": 80,
    "leva-normal": 110,
    "leva-fast": 140
};

const noteNames = [
    "C", "C#", "D", "D#", "E", "F",
    "F#", "G", "G#", "A", "A#", "B"
];

function say(message) {
    statusBox.textContent = message;
}

// ==========================================
// LOAD SMPLR
// ==========================================

async function loadLibrary() {

    if (!smplr) {

        say("Loading musical instrument library...");

        smplr = await import(
            "https://unpkg.com/smplr/dist/index.mjs"
        );
    }

    return smplr;
}

// ==========================================
// AUDIO CONTEXT
// ==========================================

async function getAudio() {

    const AudioClass =
        window.AudioContext ||
        window.webkitAudioContext;

    if (!AudioClass) {
        throw new Error("Web Audio is not supported.");
    }

    if (!audioContext) {
        audioContext = new AudioClass();
    }

    if (audioContext.state === "suspended") {
        await audioContext.resume();
    }

    return audioContext;
}

// ==========================================
// TEMPO CONTROL
// ==========================================

tempoInput.addEventListener("input", function () {

    tempoValue.textContent = this.value + " BPM";
});

rhythmInput.addEventListener("change", function () {

    const rhythm = this.value;

    if (levaTempos[rhythm]) {

        tempoInput.value = levaTempos[rhythm];

        tempoValue.textContent =
            levaTempos[rhythm] + " BPM";
    }
});

// ==========================================
// MUSICAL NOTE CONVERSION
// ==========================================

function midiToNote(midi) {

    const octave = Math.floor(midi / 12) - 1;

    const name = noteNames[
        ((midi % 12) + 12) % 12
    ];

    return name + octave;
}

function getScaleNotes() {

    const key = document.getElementById("musicKey").value;

    const scaleName = document.getElementById("scale").value;

    const root = 60 + keyValues[key];

    return scales[scaleName].map(
        semitone => root + semitone
    );
}

function getChordNotes(index, octave = 0) {

    const notes = getScaleNotes();

    return [
        notes[index % notes.length] + octave,
        notes[(index + 2) % notes.length] + octave,
        notes[(index + 4) % notes.length] + octave
    ];
}

// ==========================================
// SELECTED INSTRUMENTS
// ==========================================

function getSelectedInstruments() {

    return Array.from(
        document.querySelectorAll(
            ".manual-instruments input:checked"
        )
    ).map(input => input.value);
}

// ==========================================
// SOUNDFONT NAME RESOLUTION
// ==========================================

function normalizeName(name) {

    return name.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function findInstrument(names, candidates) {

    for (const candidate of candidates) {

        const found = names.find(
            name => normalizeName(name) ===
                    normalizeName(candidate)
        );

        if (found) return found;
    }

    return null;
}

const soundfontChoices = {

    guitar: [
        "acoustic_guitar_nylon",
        "acoustic_guitar_steel",
        "electric_guitar_clean"
    ],

    flute: [
        "flute"
    ],

    strings: [
        "string_ensemble_1",
        "string_ensemble_2",
        "slow_strings"
    ],

    harmonium: [
        "harmonium",
        "reed_organ",
        "accordion"
    ],

    bass: [
        "electric_bass_finger",
        "acoustic_bass",
        "electric_bass_pick"
    ],

    tabla: [
        "tabla",
        "taiko_drum",
        "melodic_tom"
    ]
};

// ==========================================
// LOAD REAL INSTRUMENTS
// ==========================================

async function loadSelectedInstruments(selected) {

    const library = await loadLibrary();

    const audio = await getAudio();

    const names = library.getSoundfontNames();

    for (const name of selected) {

        // DRUMS

        if (name === "drums") {

            if (!drumMachine) {

                const drumNames =
                    library.getDrumMachineNames();

                if (!drumNames.length) {
                    throw new Error(
                        "No sampled drum machine is available."
                    );
                }

                const kit = drumNames.includes("TR-808")
                    ? "TR-808"
                    : drumNames[0];

                say("Loading sampled drums: " + kit);

                drumMachine = library.DrumMachine(
                    audio,
                    {
                        instrument: kit,
                        volume: getVolume("drums")
                    }
                );

                await drumMachine.ready;
            }

            applyVolume("drums", drumMachine);

            continue;
        }

        // NATURAL GRAND PIANO

        if (name === "piano") {

            if (!piano) {

                say("Loading Steinway Grand Piano...");

                piano = library.SplendidGrandPiano(
                    audio,
                    {
                        volume: getVolume("piano"),
                        decayTime: 0.5
                    }
                );

                await piano.ready;

                // SUBTLE NATURAL STUDIO REVERB

                if (library.Reverb && piano.output.addEffect) {

                    pianoReverb = library.Reverb(audio);

                    piano.output.addEffect(
                        "studio-reverb",
                        pianoReverb,
                        0.12
                    );
                }
            }

            applyVolume("piano", piano);

            continue;
        }

        // OTHER INSTRUMENTS

        if (!loadedInstruments[name]) {

            const instrumentName = findInstrument(
                names,
                soundfontChoices[name] || []
            );

            if (!instrumentName) {
                throw new Error(
                    "Soundfont not available for: " + name
                );
            }

            say("Loading " + instrumentName + "...");

            const sound = library.Soundfont(
                audio,
                {
                    instrument: instrumentName,
                    kit: "FluidR3_GM",
                    volume: getVolume(name)
                }
            );

            await sound.ready;

            loadedInstruments[name] = sound;
        }

        applyVolume(name, loadedInstruments[name]);
    }
}

// ==========================================
// GRAND PIANO - NATURAL TOUCH & DYNAMICS
// ==========================================

function playPiano(index, duration) {

    if (!piano) return;

    const notes = getScaleNotes();

    const midi = notes[index % notes.length] + 12;

    // Balanced natural piano touch

    const velocityPattern = [
        68, 76, 84, 92, 98, 88, 78
    ];

    const velocity =
        velocityPattern[index % velocityPattern.length];

    piano.start({
        note: midiToNote(midi),
        velocity: velocity,
        duration: duration,
        time: audioContext.currentTime + 0.02
    });
}

// ==========================================
// GUITAR CHORDS
// ==========================================

function playGuitar(index, duration) {

    const guitar = loadedInstruments.guitar;

    if (!guitar) return;

    const chord = getChordNotes(index, 0);

    chord.forEach((midi, i) => {

        guitar.start({
            note: midiToNote(midi),
            velocity: 85,
            duration: duration,
            time: audioContext.currentTime + i * 0.045
        });
    });
}

// ==========================================
// FLUTE MELODY
// ==========================================

function playFlute(index, duration) {

    const flute = loadedInstruments.flute;

    if (!flute) return;

    const notes = getScaleNotes();

    const midi = notes[index % notes.length] + 12;

    flute.start({
        note: midiToNote(midi),
        velocity: 90,
        duration: duration
    });
}

// ==========================================
// STRINGS / PAD
// ==========================================

function playStrings(index, duration) {

    const strings = loadedInstruments.strings;

    if (!strings) return;

    const chord = getChordNotes(index, 0);

    chord.forEach(midi => {

        strings.start({
            note: midiToNote(midi),
            velocity: 65,
            duration: duration
        });
    });
}

// ==========================================
// HARMONIUM
// ==========================================

function playHarmonium(index, duration) {

    const harmonium = loadedInstruments.harmonium;

    if (!harmonium) return;

    const chord = getChordNotes(index, 0);

    chord.forEach(midi => {

        harmonium.start({
            note: midiToNote(midi),
            velocity: 80,
            duration: duration
        });
    });
}

// ==========================================
// BASS
// ==========================================

function playBass(index, duration) {

    const bass = loadedInstruments.bass;

    if (!bass) return;

    const notes = getScaleNotes();

    const midi = notes[index % notes.length] - 24;

    bass.start({
        note: midiToNote(midi),
        velocity: 90,
        duration: duration
    });
}

// ==========================================
// TABLA
// ==========================================

function playTabla(index, duration) {

    const tabla = loadedInstruments.tabla;

    if (!tabla) return;

    const notes = [
        "C3", "D3", "G3", "D3"
    ];

    tabla.start({
        note: notes[index % notes.length],
        velocity: 90,
        duration: duration
    });
}

// ==========================================
// DRUM MACHINE
// ==========================================

function playDrums(step) {

    if (!drumMachine) return;

    const time = audioContext.currentTime;

    if (step % 4 === 0) {

        drumMachine.start({
            note: "kick",
            velocity: 105,
            time
        });
    }

    if (step % 4 === 2) {

        drumMachine.start({
            note: "snare",
            velocity: 90,
            time
        });
    }

    drumMachine.start({
        note: "hat",
        velocity: 65,
        time
    });
}

// ==========================================
// PLAY ALL SELECTED INSTRUMENTS
// ==========================================

function playInstruments(step) {

    const selected = getSelectedInstruments();

    const duration = Math.max(
        0.12,
        (60 / Number(tempoInput.value)) * 0.85
    );

    const index = step % getScaleNotes().length;

    selected.forEach(name => {

        switch (name) {

            case "piano":
                playPiano(index, duration);
                break;

            case "guitar":
                playGuitar(index, duration);
                break;

            case "flute":
                playFlute(index, duration);
                break;

            case "strings":
                playStrings(index, duration * 1.8);
                break;

            case "harmonium":
                playHarmonium(index, duration);
                break;

            case "bass":

                if (step % 2 === 0) {
                    playBass(index, duration);
                }

                break;

            case "tabla":
                playTabla(step, duration);
                break;
        }
    });
}

// ==========================================
// MAIN RHYTHM ENGINE
// ==========================================

function nextBeat() {

    if (!playing) return;

    const rhythm = rhythmInput.value;

    const pattern = rhythmPatterns[rhythm];

    if (!pattern) {

        stopMusic();

        say("Invalid rhythm selected.");

        return;
    }

    const accent = pattern[beat % pattern.length];

    playInstruments(beat);

    if (accent) {
        playDrums(beat);
    }

    beat++;

    const bpm = Number(tempoInput.value);

    const interval = 60000 / bpm;

    timer = setTimeout(nextBeat, interval);
}

// ==========================================
// STOP ALL INSTRUMENTS
// ==========================================

function stopMusic() {

    playing = false;

    clearTimeout(timer);

    if (piano) piano.stop();

    if (drumMachine) drumMachine.stop();

    Object.values(loadedInstruments).forEach(
        instrument => instrument.stop()
    );

    say("Music stopped. Ready for another session.");
}

stopButton.addEventListener("click", stopMusic);

// ==========================================
// START MUSIC
// ==========================================

playButton.addEventListener("click", async function () {

    if (playing) return;

    const selected = getSelectedInstruments();

    if (!selected.length) {

        say("Please select at least one instrument.");

        return;
    }

    playButton.disabled = true;

    try {

        await getAudio();

        await loadSelectedInstruments(selected);

        playing = true;

        beat = 0;

        say("🎵 Natural sampled instruments are playing!");

        nextBeat();

    } catch (error) {

        playing = false;

        say("Instrument error: " + error.message);

        console.error(error);

    } finally {

        playButton.disabled = false;
    }
});

// ==========================================
// CLEAN UP
// ==========================================

window.addEventListener("pagehide", function () {

    playing = false;

    clearTimeout(timer);

    if (piano) piano.dispose();

    if (drumMachine) drumMachine.dispose();

    Object.values(loadedInstruments).forEach(
        instrument => instrument.dispose()
    );

    if (audioContext && audioContext.state !== "closed") {
        audioContext.close();
    }
});

console.log("YOUR STUDIO - Natural Sampled Sound Engine Ready");
