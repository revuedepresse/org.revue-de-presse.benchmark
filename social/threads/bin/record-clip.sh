#!/usr/bin/env bash
# Capture one screencast for the Threads App Review submission.
#
#   bin/record-clip.sh <name> [seconds]     capture, then prepare
#   bin/record-clip.sh <name> --from <file>  prepare a capture you already made
#
# Recording starts immediately and stops on <seconds> (default 240) or when
# you press ctrl-c. Nothing here captures a password: start the capture
# after signing in.
#
# --from takes any QuickTime or Cmd-Shift-5 recording and needs no
# screen-recording permission of its own.
#
# MAX_MB overrides the size ceiling (default 50).

set -euo pipefail

name="${1:-}"
source_file=""
limit_seconds=240
max_mb="${MAX_MB:-50}"

if [[ "${2:-}" == "--from" ]]; then
  source_file="${3:-}"
  [[ -n "$source_file" ]] || { echo "--from needs a file" >&2; exit 64; }
  [[ -f "$source_file" ]] || { echo "no such file: $source_file" >&2; exit 66; }
elif [[ -n "${2:-}" ]]; then
  limit_seconds="$2"
fi

if [[ -z "$name" ]]; then
  echo "usage: $(basename "$0") <name> [seconds]" >&2
  echo "       $(basename "$0") <name> --from <file>" >&2
  echo "  names used by the submission: authorization | publish | full" >&2
  exit 64
fi

if [[ ! "$name" =~ ^[a-z0-9-]+$ ]]; then
  echo "name must be lowercase letters, digits and hyphens: got '$name'" >&2
  exit 64
fi

for tool in screencapture ffmpeg ffprobe; do
  command -v "$tool" >/dev/null 2>&1 || {
    echo "missing required tool: $tool" >&2
    exit 69
  }
done

out_dir="$(cd "$(dirname "$0")/.." && pwd)/out/review"
mkdir -p "$out_dir"

raw="$out_dir/$name.mov"
final="$out_dir/$name.mp4"
max_bytes=$((max_mb * 1024 * 1024))

rm -f "$final"

if [[ -n "$source_file" ]]; then
  raw="$source_file"
  echo "Preparing '$name' from $source_file"
else
  rm -f "$raw"
  echo "Recording '$name' — ctrl-c to stop, or it stops after ${limit_seconds}s."
  echo "Start the flow now."

  # -C keeps the pointer in the footage: without it a reviewer watches
  # buttons depress with nothing on screen to depress them.
  # screencapture exits non-zero when interrupted; that is the normal stop.
  screencapture -C -v -V "$limit_seconds" "$raw" || true

  [[ -s "$raw" ]] || {
    echo "no footage captured. Grant screen recording to this terminal, or" >&2
    echo "record with Cmd-Shift-5 and re-run with: $name --from <file>" >&2
    exit 1
  }
fi

echo "Transcoding to H.264…"
# yuv420p and faststart: the combination every reviewer's player can open.
ffmpeg -nostdin -loglevel error -y -i "$raw" \
  -c:v libx264 -preset slow -crf 26 -pix_fmt yuv420p \
  -vf "scale=trunc(iw/2)*2:trunc(ih/2)*2" \
  -c:a aac -b:a 96k -movflags +faststart \
  "$final"

# An interrupted transcode leaves a headerless file that looks like an MP4
# and plays nowhere. Catch it here rather than at the upload form.
if ! ffprobe -v error -show_entries format=duration -of csv=p=0 "$final" >/dev/null 2>&1; then
  echo "transcode did not finish: $final is not playable." >&2
  echo "the capture is kept at $raw — re-run the ffmpeg step on it." >&2
  exit 1
fi

size=$(stat -f%z "$final")
duration=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$final" | cut -d. -f1)
printf 'wrote %s (%s MB, %ss)\n' "$final" "$((size / 1024 / 1024))" "$duration"

if (( size > max_bytes )); then
  # The capture is kept: re-encoding it at a higher -crf is the cheap remedy,
  # and deleting the source first would leave re-recording as the only one.
  echo "clip exceeds ${max_mb} MB. The capture is kept at $raw —" >&2
  echo "re-encode it at a higher -crf, re-record shorter, or raise MAX_MB." >&2
  exit 1
fi

# Only a capture this script made is redundant now.
[[ -n "$source_file" ]] || rm -f "$raw"
