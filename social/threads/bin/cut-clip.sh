#!/usr/bin/env bash
# Cut one permission's clip out of a single master capture.
#
#   bin/cut-clip.sh <name> <master> <auth-range> <use-range>
#
# Ranges are MM:SS-MM:SS. The authorization range is kept at the front of
# every clip because Meta asks for the OAuth flow in each recording; the use
# range is the part that exercises that one permission.
#
#   bin/cut-clip.sh threads_delete out/review/full.mp4 0:04-0:48 2:10-2:35
#
# CROP trims the frame to w:h:x:y, for keeping a desktop out of a clip:
#
#   CROP=3024:1752:0:136 bin/cut-clip.sh threads_basic …
#
# MAX_MB overrides the size ceiling (default 50).

set -euo pipefail

name="${1:-}"
master="${2:-}"
auth_range="${3:-}"
use_range="${4:-}"
max_mb="${MAX_MB:-50}"
crop="${CROP:-}"

if [[ -z "$name" || -z "$master" || -z "$auth_range" || -z "$use_range" ]]; then
  echo "usage: $(basename "$0") <name> <master> <auth-range> <use-range>" >&2
  echo "  ranges are MM:SS-MM:SS, e.g. 0:04-0:48" >&2
  exit 64
fi

[[ -f "$master" ]] || { echo "no such file: $master" >&2; exit 66; }

for tool in ffmpeg ffprobe; do
  command -v "$tool" >/dev/null 2>&1 || { echo "missing required tool: $tool" >&2; exit 69; }
done

# Sets RANGE_START and RANGE_END. Deliberately not a $(…) helper: an exit
# inside a command substitution leaves only the subshell, so a bad range
# would reach ffmpeg as an empty value.
parse_range() {
  local range="$1" label="$2"

  [[ "$range" =~ ^([0-9]+):([0-5][0-9])-([0-9]+):([0-5][0-9])$ ]] || {
    echo "$label range must read MM:SS-MM:SS: got '$range'" >&2
    exit 64
  }

  RANGE_START=$((10#${BASH_REMATCH[1]} * 60 + 10#${BASH_REMATCH[2]}))
  RANGE_END=$((10#${BASH_REMATCH[3]} * 60 + 10#${BASH_REMATCH[4]}))

  (( RANGE_END > RANGE_START )) || {
    echo "$label range ends before it starts: '$range'" >&2
    exit 64
  }
}

parse_range "$auth_range" authorization
auth_start="$RANGE_START"
auth_end="$RANGE_END"

parse_range "$use_range" use
use_start="$RANGE_START"
use_end="$RANGE_END"

duration=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$master" | cut -d. -f1)

# A capture runs a little shorter than the wall clock that timed it, so a
# range built from stage timings can end a second or two past the last frame.
# That is a rounding difference, not a mistaken range: clamp it and say so.
readonly OVERRUN_TOLERANCE=3

clamp_end() {
  local value="$1" label="$2"

  if (( value <= duration )); then
    echo "$value"
    return
  fi

  if (( value - duration <= OVERRUN_TOLERANCE )); then
    echo "the $label range ends ${value}s into a ${duration}s capture; using its last frame." >&2
    echo "$duration"
    return
  fi

  echo "the capture is ${duration}s long; ${value}s is well past its end." >&2
  exit 64
}

auth_end="$(clamp_end "$auth_end" authorization)"
use_end="$(clamp_end "$use_end" use)"

for boundary in "$auth_end" "$use_end"; do
  (( boundary <= duration )) || exit 64
done

(( auth_end > auth_start )) || { echo "the authorization range falls past the capture." >&2; exit 64; }
(( use_end > use_start )) || { echo "the use range falls past the capture." >&2; exit 64; }

if [[ -n "$crop" && ! "$crop" =~ ^[0-9]+:[0-9]+:[0-9]+:[0-9]+$ ]]; then
  echo "CROP must read w:h:x:y in whole pixels: got '$crop'" >&2
  exit 64
fi

crop_filter=""
if [[ -n "$crop" ]]; then
  crop_filter=",crop=$crop"
fi

out_dir="$(cd "$(dirname "$0")/.." && pwd)/out/review"
mkdir -p "$out_dir"
final="$out_dir/$name.mp4"
rm -f "$final"

echo "Cutting $name: authorization ${auth_range}, use ${use_range}${crop:+, cropped to $crop}…"

# Re-encoding, not stream-copying: a copy would start the clip at the nearest
# keyframe before the range and show seconds the range excluded.
ffmpeg -nostdin -loglevel error -y -i "$master" -filter_complex "
  [0:v]trim=start=${auth_start}:end=${auth_end},setpts=PTS-STARTPTS${crop_filter}[a];
  [0:v]trim=start=${use_start}:end=${use_end},setpts=PTS-STARTPTS${crop_filter}[b];
  [a][b]concat=n=2:v=1:a=0[v]" \
  -map "[v]" -c:v libx264 -preset slow -crf 26 -pix_fmt yuv420p \
  -movflags +faststart "$final"

if ! ffprobe -v error -show_entries format=duration -of csv=p=0 "$final" >/dev/null 2>&1; then
  echo "cut did not finish: $final is not playable." >&2
  exit 1
fi

size=$(stat -f%z "$final")
cut_duration=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$final" | cut -d. -f1)
printf 'wrote %s (%s MB, %ss)\n' "$final" "$((size / 1024 / 1024))" "$cut_duration"

if (( size > max_mb * 1024 * 1024 )); then
  echo "clip exceeds ${max_mb} MB — re-encode at a higher -crf or raise MAX_MB." >&2
  exit 1
fi
