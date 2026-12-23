# Telegram Serverless music editor

Experimental JavaScript alternative to the existing Python bot. The Python
version is unchanged. Not yet tested on Telegram Serverless.

## Features
- Private audio messages: collect filename, title and artist.
- Send a photo to replace embedded artwork, or /skip to preserve it.
- /cancel resets the dialog; /start starts again.
- State is stored in KV for one hour.
- Download, edit ID3 frames and send the resulting MP3 without re-encoding.

## Supported files
MP3 only. ID3v2.3 and v2.4 with ordinary headers, or MP3 without an ID3v2
header. The custom editor rejects unsupported tag versions and header flags.
Existing non-title/artist frames are copied; APIC frames are replaced only
when a new cover is supplied. This is not a full general-purpose tag library.
JPEG and PNG covers are supported. Telegram may resize photos.
The Bot API limits downloads to 20 MB and uploads to 50 MB. Files are held in
memory during editing; runtime memory and execution limits need real testing.
Other audio formats are not supported. No npm library is required at runtime.

## Setup and test
1. Enable Serverless for a separate test bot in BotFather if available.
2. Install Node.js 18+ and the Telegram CLI: `npm install -g @tgcloud/cli`.
3. From the repository root run `npx tgcloud login` and enter the separate
   CLI access token from BotFather (Serverless > CLI Access).
4. Run `npx tgcloud status` and `npx tgcloud push`. A full push mirrors the
   local modules and can remove other deployed modules. Use a test bot.
5. Check `npx tgcloud webhook`; if out of sync use `npx tgcloud webhook sync`.
6. Send a small MP3 to the bot, enter filename, title and artist, then send a
   photo or /skip. Download the result and verify tags and audio playback.
7. Test both a file with existing tags and one without, Unicode text, /cancel,
   oversized files and unsupported tags. Retry with /skip if artwork fails.

No credentials should be committed. Do not use the same bot simultaneously
with the Python polling process and the Serverless webhook.
The editor is implemented locally but has not been validated on the platform.
Official documentation: https://core.telegram.org/bots/serverless/
