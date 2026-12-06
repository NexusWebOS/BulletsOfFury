"""Master Chronos's fictional radio lines through the local Windows arcade voice."""
from pathlib import Path
import subprocess

import imageio_ffmpeg


ROOT = Path(__file__).resolve().parents[1]
SCRATCH = ROOT / '_shots/chronos-toss-1205'
OUTPUT = ROOT / 'assets/game/shared/audio/chronos_activation_1205'
SCRIPT = r"""
$ErrorActionPreference = 'Stop'
$source = [Console]::In.ReadToEnd().Split([char]10, 2)
Add-Type -AssemblyName System.Speech
$voice = [System.Speech.Synthesis.SpeechSynthesizer]::new()
$format = [System.Speech.AudioFormat.SpeechAudioFormatInfo]::new(
    22050, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen,
    [System.Speech.AudioFormat.AudioChannel]::Mono)
$voice.SelectVoice('Microsoft David Desktop')
$voice.Rate = 2
$voice.Volume = 100
try {
    $voice.SetOutputToWaveFile($source[0].TrimEnd([char]13), $format)
    $voice.Speak($source[1])
}
finally {
    $voice.Dispose()
}
"""
LINES = (
    ('chant', 'Krohm vehl tahl', 1.06),
    ('activate', 'Chromium Armor Mode, Activate!', 1.22),
    ('rock', "Let's Rock!", 1.12),
)


def main():
    SCRATCH.mkdir(parents=True, exist_ok=True)
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for name, line, tempo in LINES:
        raw = SCRATCH / f'{name}-voice.wav'
        subprocess.run(['pwsh', '-NoProfile', '-Command', SCRIPT],
                       input=f'{raw}\n{line}', text=True, check=True)
        chain = (f'asetrate=17700,aresample=22050,atempo={tempo},highpass=f=85,lowpass=f=4350,'
                 'aecho=0.79:0.83:32|76:0.19|0.13,'
                 'acompressor=threshold=0.14:ratio=2.4:attack=7:release=88,'
                 'silenceremove=start_periods=1:start_duration=0.025:start_threshold=-48dB,'
                 'volume=3dB,alimiter=limit=0.92:level=0')
        subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-hide_banner', '-loglevel', 'error', '-y',
                        '-i', str(raw), '-af', chain, '-c:a', 'libmp3lame', '-q:a', '3',
                        str(OUTPUT / f'{name}.mp3')], check=True)


if __name__ == '__main__':
    main()
