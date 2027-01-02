
/* ==========================================
   YOUR STUDIO - AI ANALYSIS 2.0
   Improved Vocal Melody Detection
   Overlapping Frames + Pitch Smoothing
========================================== */

window.analyseVoice = async function(blob) {

    const AudioClass =
        window.AudioContext || window.webkitAudioContext;

    if (!AudioClass) {
        throw new Error("Web Audio is not supported.");
    }

    const context = new AudioClass();

    try {
        const buffer = await context.decodeAudioData(
            await blob.arrayBuffer()
        );

        const mono = new Float32Array(buffer.length);

        for (let c = 0; c < buffer.numberOfChannels; c++) {
            const channel = buffer.getChannelData(c);

            for (let i = 0; i < channel.length; i++) {
                mono[i] += channel[i] / buffer.numberOfChannels;
            }
        }

        const reduced = downsampleAudio(
            mono,
            buffer.sampleRate,
            11025
        );

        const data = reduced.data;
        const rate = reduced.sampleRate;

        // More frequent analysis frames
        const frameSize = 2048;
        const hopSize = 512;
        const frameSeconds = hopSize / rate;

        let frames = [];
        let energyValues = [];
        let chroma = new Array(12).fill(0);
        let pitches = [];

        for (
            let start = 0;
            start + frameSize <= data.length;
            start += hopSize
        ) {

            const segment = data.subarray(
                start,
                start + frameSize
            );

            let energy = 0;

            for (let i = 0; i < segment.length; i++) {
                energy += segment[i] * segment[i];
            }

            energyValues.push(
                Math.sqrt(energy / segment.length)
            );

            const pitch = detectPitch(segment, rate);

            if (!pitch || pitch.confidence < 0.55) {
                frames.push(null);
                continue;
            }

            const note = frequencyToNote(pitch.frequency);

            frames.push({
                midi: note.midi,
                frequency: pitch.frequency,
                confidence: pitch.confidence,
                time: start / rate
            });

            chroma[note.midi % 12] += pitch.confidence;
            pitches.push(pitch.frequency);
        }

        if (pitches.length < 3) {
            throw new Error("Not enough clear vocal notes detected.");
        }

        // Smooth sudden pitch jumps
        frames = frames.map((frame, index) => {

            if (!frame) return null;

            const nearby = frames
                .slice(
                    Math.max(0, index - 1),
                    Math.min(frames.length, index + 2)
                )
                .filter(Boolean)
                .map(item => item.midi)
                .sort((a, b) => a - b);

            const midi = nearby[
                Math.floor(nearby.length / 2)
            ];

            return {
                ...frame,
                midi: midi
            };
        });

        // Convert frames into sustained musical notes
        const notes = [];
        let active = null;

        function finishNote() {

            if (!active) return;

            const duration = active.end - active.time;

            if (duration >= 0.07) {

                const frequency =
                    active.frequencyTotal / active.count;

                const musicalNote = frequencyToNote(frequency);

                notes.push({
                    name: musicalNote.name + musicalNote.octave,
                    note: musicalNote.name,
                    frequency: frequency,
                    confidence: active.confidence / active.count,
                    cents: musicalNote.cents,
                    time: active.time,
                    duration: duration
                });
            }

            active = null;
        }

        frames.forEach(frame => {

            if (!frame) {
                finishNote();
                return;
            }

            if (!active || active.midi !== frame.midi) {

                finishNote();

                active = {
                    midi: frame.midi,
                    time: frame.time,
                    end: frame.time + frameSeconds,
                    frequencyTotal: frame.frequency,
                    confidence: frame.confidence,
                    count: 1
                };

            } else {

                active.end = frame.time + frameSeconds;
                active.frequencyTotal += frame.frequency;
                active.confidence += frame.confidence;
                active.count++;
            }
        });

        finishNote();

        if (notes.length < 3) {
            throw new Error("Could not extract a stable melody.");
        }

        // Count musical notes
        const noteCounts = {};

        notes.forEach(item => {
            noteCounts[item.note] =
                (noteCounts[item.note] || 0) + 1;
        });

        const commonNotes = Object.entries(noteCounts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 7);

        // Median pitch
        pitches.sort((a, b) => a - b);

        const averagePitch =
            pitches[Math.floor(pitches.length / 2)];

        return {
            duration: buffer.duration,
            notes: notes,
            key: getMusicalKey(chroma),
            tempo: estimateTempo(
                energyValues,
                frameSeconds
            ),
            averagePitch: averagePitch,
            commonNotes: commonNotes,
            noteCount: notes.length
        };

    } finally {
        await context.close();
    }
};

console.log("YOUR STUDIO AI Analysis 2.0 Loaded!");
