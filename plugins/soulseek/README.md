# Soulseek

Finds and downloads music and books on the [Soulseek](https://www.slsknet.org) network through your
own [slskd](https://github.com/slskd/slskd), for requests and for searches by hand. Needs Valence
1.11.0 or later and slskd 0.26.0 or later.

## Setting it up

1. **Run slskd** next to Valence, signed in to Soulseek, and give it an API key with read-write
   access under `web.authentication.api_keys` in its settings.
2. **Share slskd's downloads folder with Valence's requests service.** Mount the same folder into
   both containers, such as `/downloads/soulseek`.
3. In Valence, install **Soulseek** from **Admin → Plugins**, and in its settings give:
   - **slskd address:** where Valence reaches slskd on your network, such as `http://slskd:5030`.
     This is the only address the plugin can reach. An address on this machine itself
     (`127.0.0.1`) is refused, so use slskd's container name or its address on your network.
   - **slskd API key:** the key from step 1.
4. In **Admin → Downloads → Clients**, **Add a download client**, choose **Plugin** and then
   **Soulseek**, and set its download folder to the shared folder from step 2.
5. Press **Test**: it shows slskd's version, and says so if slskd isn't signed in to Soulseek.

## What it does

- **Searching:** when Valence looks for an album or a book, it searches Soulseek beside your
  indexers. Each folder somebody shares becomes one release, named `Artist - Album [FLAC]` from
  its folders and how its songs sound, and is judged by your quality profile like any other.
  People with a free upload slot come first. **Search time** sets how long it listens for answers.
  **Only from people with a free slot** leaves out anybody whose uploads are all busy.
- **Single songs:** when Valence asks for one song on its own, it searches Soulseek for the artist
  and the song. Each file named for the song becomes a release by itself, named
  `Artist - Album - 02 Song [FLAC]`, so only that song is downloaded. A Valence too old to ask for
  songs only ever asks for albums.
- **Downloading:** a chosen folder is downloaded by slskd as one batch into
  `valence/<id>` inside its downloads folder, and its progress shows in Valence's downloads.
- **Filing:** once every file has arrived, Valence moves the files from the shared folder into
  your library. A folder where any file failed is marked failed, so Valence can try another.

Removing a download in Valence stops it in slskd and takes it off slskd's list.
