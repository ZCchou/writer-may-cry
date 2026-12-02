"""Regenerate the local intro + music PCM sequence; requires miniaudio."""
from pathlib import Path
import re
import wave
import miniaudio

root = Path(__file__).resolve().parent.parent
runtime = root / 'assets' / 'runtime'
timing = (root / 'src/shared/storm-timing.ts').read_text(encoding='utf-8')
intro_ms = int(re.search(r'STORM_INTRO_MS = (\d+)', timing).group(1))
intro = miniaudio.decode_file(str(runtime / 'you-shall-die.mp3'), nchannels=2,
                             sample_rate=48000, output_format=miniaudio.SampleFormat.SIGNED16)
intro_pcm = intro.samples.tobytes()
intro_size = intro_ms * 48 * 2 * 2
if len(intro_pcm) > intro_size:
    raise ValueError('Spoken clip exceeds configured intro; refusing to truncate it')
with wave.open(str(runtime / 'storm.wav'), 'rb') as music:
    if (music.getnchannels(), music.getsampwidth(), music.getframerate()) != (2, 2, 48000):
        raise ValueError('Unexpected music PCM format')
    music_pcm = music.readframes(music.getnframes())
with wave.open(str(runtime / 'storm-sequence.wav'), 'wb') as output:
    output.setnchannels(2)
    output.setsampwidth(2)
    output.setframerate(48000)
    output.writeframes(intro_pcm + bytes(intro_size - len(intro_pcm)) + music_pcm)
print(f'Wrote spoken intro ({intro_ms}ms) then complete music, without overlap')
