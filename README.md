# Music Display

A VS Code sidebar view that shows the album cover, title and artist of the song playing on my Spotify account.

A personal project to learn TypeScript, VS Code extensions and the Spotify Web API.

## Requirements

- A Spotify app in the developer dashboard (client ID and secret)
- Redirect URI `http://127.0.0.1:8888/callback`
- VS Code setting `"http.fetchAdditionalSupport": false` (without it, login hung on my machine)

## Usage

1. Run `Music Display: Log in` from the Command Palette.
2. Enter the client ID and secret, then approve access in the browser.
3. Open the Music Display icon in the Activity Bar. If it was already open, reload the window.

The view updates about every 2 seconds.

## Notes

- Spotify login expires after 6 months; log in again when it does.
- Data and artwork are provided by Spotify.