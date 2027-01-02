
/* ==========================================
   YOUR STUDIO — AI VOICE ANALYSIS ENGINE
   Melody • Notes • Key • Tempo • Pauses
   Version 1.0
========================================== */

(function () {
    "use strict";

    const SAMPLE_RATE = 22050;
    const FRAME_SIZE = 4096;
    const HOP_SIZE = 2048;

    const NOTE_NAMES = [
        "C", "C#", "D", "D#", "E", "F",
        "F#", "G", "G#", "A", "A#", "B"
    ];

    const MAJOR_PROFILE = [
        6.35, 2.23, 3.48, 2.33, 4.38, 4.09,
        2.52, 5.19, 2.39, 3.66, 2.29, 2.88
    ];

    const MINOR_PROFILE = [
        6.33, 2.68, 3.52, 5.38, 2.60, 3.53,
        2.54, 4.75, 3.98, 2.69, 3.34, 3.17
    ];

    function frequencyToNote(frequency) {
        if (!frequency || frequency <= 0) return null;

        const midi = Math.round(
            69 + 12 * Math.log2(frequency / 440)
        );

        const note = NOTE_NAMES[
            ((midi % 12) + 12) % 12
        ];

        const octave = Math.floor(midi / 12) - 1;

        return {
            name: note + octave,
            pitchClass: ((midi % 12) + 12) % 12,
            midi: midi
        };
    }

    function resampleAudio(input, originalRate) {
        if (originalRate === SAMPLE_RATE) {
            return input;
        }

        const ratio = originalRate / SAMPLE_RATE;
        const outputLength = Math.floor(
            input.length / ratio
        );

        const output = new Float32Array(outputLength);

        for (let i = 0; i < outputLength; i++) {
            const position = i * ratio;
            const index = Math.floor(position);
            const fraction = position - index;

            const a = input[index] || 0;
            const b = input[index + 1] || a;

            output[i] = a + (b - a) * fraction;
        }

        return output;
    }

    function getMonoAudio(audioBuffer) {
        const length = audioBuffer.length;
        const channels = audioBuffer.numberOfChannels;

        const mono = new Float32Array(length);

        for (let c = 0; c < channels; c++) {
            const channel = audioBuffer.getChannelData(c);

            for (let i = 0; i < length; i++) {
                mono[i] += channel[i] / channels;
            }
        }

        return resampleAudio(
            mono,
            audioBuffer.sampleRate
        );
    }

    // YIN-style pitch detection
    function detectPitch(buffer) {
        const size = buffer.length;

        let energy = 0;

        for (let i = 0; i < size; i++) {
            energy += buffer[i] * buffer[i];
        }

        const rms = Math.sqrt(energy / size);

        if (rms < 0.008) return null;

        const minLag = Math.floor(
            SAMPLE_RATE / 1000
        );

        const maxLag = Math.min(
            Math.floor(SAMPLE_RATE / 65),
            Math.floor(size / 2)
        );

        const difference = new Float32Array(
            maxLag + 1
        );

        for (let lag = minLag; lag <= maxLag; lag++) {
            let sum = 0;

            for (let i = 0; i < size - lag; i++) {
                const delta = buffer[i] - buffer[i + lag];
                sum += delta * delta;
            }

            difference[lag] = sum;
        }

        // Cumulative mean normalized difference
        let runningSum = 0;
        const normalized = new Float32Array(maxLag + 1);

        for (let lag = minLag; lag <= maxLag; lag++) {
            runningSum += difference[lag];

            normalized[lag] =
                runningSum > 0
                    ? difference[lag] * (lag - minLag + 1) /
                      runningSum
                    : 1;
        }

        let selectedLag = -1;

        for (let lag = minLag + 1; lag < maxLag; lag++) {
            if (
                normalized[lag] < 0.18 &&
                normalized[lag] <= normalized[lag + 1]
            ) {
                selectedLag = lag;
                break;
            }
        }

        if (selectedLag === -1) {
            let bestValue = 1;

            for (let lag = minLag; lag <= maxLag; lag++) {
                if (normalized[lag] < bestValue) {
                    bestValue = normalized[lag];
                    selectedLag = lag;
                }
            }
        }

        if (
            selectedLag < 0 ||
            normalized[selectedLag] > 0.35
        ) {
            return null;
        }

        // Small interpolation for better accuracy
        const left = normalized[selectedLag - 1] || 1;
        const center = normalized[selectedLag];
        const right = normalized[selectedLag + 1] || 1;

        const denominator = left - 2 * center + right;

        let refinedLag = selectedLag;

        if (Math.abs(denominator) > 0.000001) {
            refinedLag +=
                0.5 * (left - right) / denominator;
        }

        const frequency = SAMPLE_RATE / refinedLag;

        if (frequency < 65 || frequency > 1000) {
            return null;
        }

        return frequency;
    }

    function getMusicalKey(notes) {
        const histogram = new Array(12).fill(0);

        notes.forEach(item => {
            if (item.note) {
                histogram[item.note.pitchClass] +=
                    item.duration || 1;
            }
        });

        let bestScore = -Infinity;
        let bestKey = "Undetermined";

        for (let root = 0; root < 12; root++) {
            let majorScore = 0;
            let minorScore = 0;

            for (let i = 0; i < 12; i++) {
                const index = (i + root) % 12;

                majorScore +=
                    histogram[index] * MAJOR_PROFILE[i];

                minorScore +=
                    histogram[index] * MINOR_PROFILE[i];
            }

            if (majorScore > bestScore) {
                bestScore = majorScore;
                bestKey = NOTE_NAMES[root] + " Major";
            }

            if (minorScore > bestScore) {
                bestScore = minorScore;
                bestKey = NOTE_NAMES[root] + " Minor";
            }
        }

        const total = histogram.reduce(
            (a, b) => a + b, 0
        );

        if (total < 2) return "Insufficient notes";

        return bestKey;
    }

    function estimateTempo(samples) {
        const windowSize = 1024;
        const envelope = [];

        for (
            let i = 0;
            i + windowSize < samples.length;
            i += windowSize
        ) {
            let energy = 0;

            for (let j = 0; j < windowSize; j++) {
                energy += samples[i + j] *
                          samples[i + j];
            }

            envelope.push(Math.sqrt(energy / windowSize));
        }

        if (envelope.length < 20) return 0;

        const onset = [];

        for (let i = 1; i < envelope.length; i++) {
            onset.push(
                Math.max(0, envelope[i] - envelope[i - 1])
            );
        }

        const framesPerSecond =
            SAMPLE_RATE / windowSize;

        let bestLag = 0;
        let bestScore = 0;

        const minLag = Math.floor(
            framesPerSecond * 60 / 180
        );

        const maxLag = Math.floor(
            framesPerSecond * 60 / 55
        );

        for (let lag = minLag; lag <= maxLag; lag++) {
            let score = 0;

            for (let i = lag; i < onset.length; i++) {
                score += onset[i] * onset[i - lag];
            }

            if (score > bestScore) {
                bestScore = score;
                bestLag = lag;
            }
        }

        if (!bestLag || bestScore === 0) return 0;

        return Math.round(
            60 * framesPerSecond / bestLag
        );
    }

    function detectNotes(samples) {
        const frames = [];
        const notes = [];

        for (
            let start = 0;
            start + FRAME_SIZE <= samples.length;
            start += HOP_SIZE
        ) {
            const frame = samples.subarray(
                start,
                start + FRAME_SIZE
            );

            const frequency = detectPitch(frame);

            const time = start / SAMPLE_RATE;

            if (frequency) {
                const note = frequencyToNote(frequency);

                frames.push({
                    time,
                    frequency,
                    note
                });
            } else {
                frames.push({
                    time,
                    frequency: null,
                    note: null
                });
            }
        }

        // Join consecutive matching notes
        let current = null;

        frames.forEach(frame => {
            if (
                frame.note &&
                current &&
                frame.note.name === current.name
            ) {
                current.duration +=
                    HOP_SIZE / SAMPLE_RATE;

                current.frequencies.push(frame.frequency);
            } else {
                if (current) {
                    current.averageFrequency =
                        current.frequencies.reduce(
                            (a, b) => a + b, 0
                        ) / current.frequencies.length;

                    delete current.frequencies;
                    notes.push(current);
                }

                current = frame.note
                    ? {
                        name: frame.note.name,
                        note: frame.note,
                        start: frame.time,
                        duration: HOP_SIZE / SAMPLE_RATE,
                        frequencies: [frame.frequency]
                    }
                    : null;
            }
        });

        if (current) {
            current.averageFrequency =
                current.frequencies.reduce(
                    (a, b) => a + b, 0
                ) / current.frequencies.length;

            delete current.frequencies;
            notes.push(current);
        }

        // Remove very short unreliable detections
        const reliableNotes = notes.filter(
            n => n.duration >= 0.07
        );

        return { frames, notes: reliableNotes };
    }

    function detectPauses(frames, audioDuration) {
        const pauses = [];
        let pauseStart = null;

        frames.forEach(frame => {
            if (!frame.frequency) {
                if (pauseStart === null) {
                    pauseStart = frame.time;
                }
            } else if (pauseStart !== null) {
                const duration = frame.time - pauseStart;

                if (duration >= 0.30) {
                    pauses.push({
                        start: pauseStart,
                        duration
                    });
                }

                pauseStart = null;
            }
        });

        if (pauseStart !== null) {
            const duration = audioDuration - pauseStart;

            if (duration >= 0.30) {
                pauses.push({
                    start: pauseStart,
                    duration
                });
            }
        }

        return pauses;
    }

    function formatTime(seconds) {
        const minutes = Math.floor(seconds / 60);
        const remaining = (seconds % 60).toFixed(1);

        return minutes + ":" +
            String(remaining).padStart(4, "0");
    }

    function showResults(result) {
        const status = document.getElementById(
            "analysisStatus"
        );

        if (!status) return;

        const noteNames = result.notes.map(
            n => n.name
        );

        const uniqueNotes = [
            ...new Set(noteNames)
        ];

        let report = "";

        report += "🎼 VOICE ANALYSIS COMPLETE\n\n";
        report += "Duration: " +
            formatTime(result.duration) + "\n";

        report += "Estimated Key: " +
            result.key + "\n";

        report += "Estimated Tempo: " +
            (result.tempo
                ? result.tempo + " BPM"
                : "Not detected") + "\n";

        report += "Detected Notes: " +
            result.notes.length + "\n";

        report += "Unique Notes: " +
            uniqueNotes.length + "\n";

        report += "Detected Pauses: " +
            result.pauses.length + "\n\n";

        report += "🎵 MELODY SEQUENCE\n";

        report += uniqueNotes.length
            ? uniqueNotes.join(" → ")
            : "No reliable melody detected";

        report += "\n\n🎹 NOTE DETAILS\n";

        result.notes.slice(0, 60).forEach(n => {
            report +=
                n.name +
                " | " +
                formatTime(n.start) +
                " | " +
                n.duration.toFixed(2) +
                " sec\n";
        });

        if (result.notes.length > 60) {
            report += "\nShowing first 60 note events.\n";
        }

        report += "\n⏸ PAUSES\n";

        if (result.pauses.length) {
            result.pauses.slice(0, 20).forEach(p => {
                report +=
                    formatTime(p.start) +
                    " | " +
                    p.duration.toFixed(2) +
                    " sec\n";
            });
        } else {
            report += "No long pauses detected.\n";
        }

        report +=
            "\nNote: Key and tempo are estimates. " +
            "Voice pitch detection may vary with " +
            "background music and recording quality.";

        status.textContent = report;
    }

    // Main function called by AI Studio
    window.analyseVoice = async function (blob) {
        const status = document.getElementById(
            "analysisStatus"
        );

        try {
            if (!blob) {
                const preview = document.getElementById(
                    "audioPreview"
                );

                if (preview && preview.src) {
                    const response = await fetch(preview.src);
                    blob = await response.blob();
                }
            }

            if (!blob) {
                throw new Error(
                    "Please upload or record your singing first."
                );
            }

            if (status) {
                status.textContent =
                    "🎧 Analysing your voice... Please wait.";
            }

            const AudioContextClass =
                window.AudioContext ||
                window.webkitAudioContext;

            if (!AudioContextClass) {
                throw new Error(
                    "Your browser does not support Web Audio."
                );
            }

            const audioContext = new AudioContextClass();

            const arrayBuffer = await blob.arrayBuffer();

            const audioBuffer =
                await audioContext.decodeAudioData(arrayBuffer);

            const mono = getMonoAudio(audioBuffer);

            const detected = detectNotes(mono);

            const pauses = detectPauses(
                detected.frames,
                audioBuffer.duration
            );

            const result = {
                duration: audioBuffer.duration,
                key: getMusicalKey(detected.notes),
                tempo: estimateTempo(mono),
                notes: detected.notes,
                pauses: pauses
            };

            window.lastVoiceAnalysis = result;

            showResults(result);

            await audioContext.close();

            return result;

        } catch (error) {
            console.error("AI Analysis Error:", error);

            if (status) {
                status.textContent =
                    "Analysis Error: " + error.message;
            }

            return null;
        }
    };

    console.log("YOUR STUDIO AI Analysis Engine loaded.");

})();
