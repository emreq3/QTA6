"""Edit a real record_teaser.cjs capture into a short, captioned H.264/AAC trailer.

Requires ffmpeg/ffprobe. Music is an offline render of the project's own menu track.
Example: python scripts/build_teaser.py --capture /tmp/qta6-teaser/capture.json --music /tmp/music/track_menu.wav
"""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile


def run(*args: str) -> None:
    subprocess.run(args, check=True)


def timestamp(seconds: float) -> str:
    n = round(seconds * 1000)
    return f"{n // 3600000:02}:{n // 60000 % 60:02}:{n // 1000 % 60:02},{n % 1000:03}"


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument('--capture', type=Path, required=True)
    ap.add_argument('--music', type=Path, required=True)
    ap.add_argument('--out', type=Path, default=Path('submission/demo/QTA6_teaser.mp4'))
    ap.add_argument('--font', default='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf')
    args = ap.parse_args()
    capture = json.loads(args.capture.read_text())
    assert not capture['errors'], capture['errors']
    assert len(capture['scenes']) == 11
    args.out.parent.mkdir(parents=True, exist_ok=True)
    subtitles, timeline, cursor = [], [], 0.0
    with tempfile.TemporaryDirectory(prefix='qta6-teaser-') as folder:
        tmp = Path(folder)
        for index, scene in enumerate(capture['scenes']):
            duration = round(scene['end'] - scene['start'], 3)
            caption = tmp / f'{index}.txt'
            caption.write_text(scene['caption'], encoding='utf-8')
            # Preserve the entire game frame; captions occupy a separate letterbox band.
            vf = (f"scale=1152:648,pad=1280:720:64:0:color=0x0b0818,"
                  f"drawtext=fontfile={args.font}:textfile={caption}:fontsize=22:fontcolor=white:x=(w-tw)/2:y=674,"
                  f"fade=t=in:d=0.12,fade=t=out:st={max(0, duration-0.12)}:d=0.12")
            run('ffmpeg', '-y', '-v', 'error', '-ss', str(scene['start']), '-i', capture['recording'],
                '-t', str(duration), '-vf', vf, '-an', '-r', '25', '-c:v', 'libx264', '-preset', 'veryfast',
                '-crf', '23', '-pix_fmt', 'yuv420p', '-threads', '2', str(tmp / f'{index}.mp4'))
            subtitles.append(f"{index+1}\n{timestamp(cursor)} --> {timestamp(cursor+duration)}\n{scene['caption']}\n")
            timeline.append({'name': scene['name'], 'start': round(cursor, 3), 'end': round(cursor+duration, 3), 'caption': scene['caption']})
            cursor += duration
        listing = tmp / 'concat.txt'
        listing.write_text(''.join(f"file '{tmp / f'{i}.mp4'}'\n" for i in range(len(timeline))))
        joined = tmp / 'joined.mp4'
        run('ffmpeg', '-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', str(listing), '-c', 'copy', str(joined))
        run('ffmpeg', '-y', '-v', 'error', '-i', str(joined), '-stream_loop', '-1', '-i', str(args.music),
            '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k',
            '-af', f'volume=0.45,afade=t=in:d=0.8,afade=t=out:st={max(0,cursor-2)}:d=2',
            '-t', str(cursor), '-movflags', '+faststart', str(args.out))
    args.out.with_suffix('.srt').write_text('\n'.join(subtitles), encoding='utf-8')
    probe = json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-show_format', '-show_streams', '-of', 'json', str(args.out)]))
    report = {k: v for k, v in capture.items() if k not in ('recording', 'scenes')}
    report.update({'video': args.out.name, 'sha256': hashlib.sha256(args.out.read_bytes()).hexdigest(),
                   'duration_seconds': float(probe['format']['duration']), 'size_bytes': args.out.stat().st_size,
                   'video_codec': probe['streams'][0]['codec_name'], 'audio_codec': probe['streams'][1]['codec_name'],
                   'dimensions': [probe['streams'][0]['width'], probe['streams'][0]['height']],
                   'fps': probe['streams'][0]['r_frame_rate'], 'captions': 'English, burned in and supplied as SRT',
                   'audio': 'Project-original menu music, rendered with the existing audio lab; edited music bed, not captured live effects. No narration.',
                   'timeline': timeline})
    args.out.with_suffix('.json').write_text(json.dumps(report, ensure_ascii=False, indent=2)+'\n')
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
