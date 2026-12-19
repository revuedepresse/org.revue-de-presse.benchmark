# Play release — version 28

**Release name (internal, Play Console, max 50 chars)**

    28 — raccourcis par liste

**Version**: `appVersionName` 28, `appVersionCode` 28, `appVersion` 28.
Play rejects an upload whose code does not exceed the last one; 27 shipped.

Do not bump those by hand. `bubblewrap update`, which `make build-twa` runs,
increments all three itself — that is how 26 became 27 in the last release
commit. Leave the manifest at the number that shipped and let the build
raise it; bumping first lands one number too high.

**What is actually in the bundle.** The app renders the live site, so every
web change since 27 already reached users without an update. The app-level
change is the launcher shortcuts: one per list, restored now that the two
beyond the French media are public. The notes mention the recent site
improvements because that is what a reader of the listing wants to know, not
because this bundle carries them.

**Target API.** `nuxt/scripts/twa.sh` re-pins `targetSdkVersion 36` after
every bubblewrap update, since the template still emits 35. Nothing to do
here beyond running the build through that script.

**Build**

    cd nuxt
    make build-twa     # updates the project, bumps the version, signs

It takes the signing passwords from `nuxt/.env` when they are not already
exported, so there is nothing to type. An exported value still wins, which
leaves CI free to pass them another way. `make update-twa` on its own
regenerates the project without signing — note that it bumps the version
too, so running it and then building raises the number twice.

Then upload the `.aab` to the Play Console, paste the notes from
`fr-FR.txt` and `en-US.txt`, and use the release name above.
