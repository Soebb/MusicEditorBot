# Telegram Serverless experiment

The existing Python bot is unchanged. The experimental handler is in
`tgcloud/handlers/message.js`. It accepts private audio messages and collects
filename, title and artist using KV with a one-hour expiry. /cancel resets it.

**Not ready for deployment as a music editor:** artwork and tag rewriting,
file download and sending are not implemented. The handler currently stops
after collecting the artist. Do not deploy to the production bot.

Telegram documents a 20 MB limit for Bot API file downloads and 50 MB for
uploads. The JavaScript library mp3tag.js is a candidate for ID3 editing, but
its compatibility with the Serverless runtime has not been tested.

See https://core.telegram.org/bots/serverless/ for setup. Serverless must be
enabled in BotFather and a separate CLI access token obtained before testing.
Never commit tokens. A full push mirrors the local cloud project and can
remove other deployed modules; use a separate test bot.
