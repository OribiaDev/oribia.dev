
const USERNAME = "OribiaDev";
const API = "https://api.listenbrainz.org/1/user";

const artworkCache = new Map();

function getSpotifyTrackUrl(...values) {
    for (const value of values) {
        if (!value) continue;

        const match = String(value).match(
            /https:\/\/open\.spotify\.com\/track\/[a-zA-Z0-9]+/
        );

        if (match) {
            return match[0];
        }

        if (/^[a-zA-Z0-9]{22}$/.test(String(value))) {
            return `https://open.spotify.com/track/${value}`;
        }
    }

    return "";
}

function getSpotifyAlbumUrl(value) {
    if (!value) return "";

    const match = String(value).match(
        /https:\/\/open\.spotify\.com\/album\/[a-zA-Z0-9]+/
    );

    return match ? match[0] : "";
}

async function getArtwork(metadata) {
    const additional = metadata.additional_info || {};
    const mapping = metadata.mbid_mapping || {};

    // 1. Cover Art Archive
    if (mapping.caa_release_mbid && mapping.caa_id) {
        return `https://coverartarchive.org/release/${mapping.caa_release_mbid}/${mapping.caa_id}-250.jpg`;
    }

    if (mapping.caa_release_mbid) {
        return `https://coverartarchive.org/release/${mapping.caa_release_mbid}/front-250`;
    }

    // 2. Spotify album artwork
    const albumUrl = getSpotifyAlbumUrl(additional.spotify_album_id);

    if (albumUrl) {
        if (artworkCache.has(albumUrl)) {
            return artworkCache.get(albumUrl);
        }

        try {
            const response = await fetch(
                `https://open.spotify.com/oembed?url=${encodeURIComponent(albumUrl)}`
            );

            if (response.ok) {
                const data = await response.json();

                if (data.thumbnail_url) {
                    artworkCache.set(albumUrl, data.thumbnail_url);
                    return data.thumbnail_url;
                }
            }
        } catch (error) {
            console.warn("Spotify artwork lookup failed:", error);
        }
    }

    // 3. iTunes artwork fallback
    const cacheKey = `${metadata.artist_name}-${metadata.track_name}`;

    if (artworkCache.has(cacheKey)) {
        return artworkCache.get(cacheKey);
    }

    try {
        const term = encodeURIComponent(
            `${metadata.artist_name} ${metadata.track_name}`
        );

        const response = await fetch(
            `https://itunes.apple.com/search?term=${term}&entity=song&limit=5`
        );

        if (!response.ok) return "";

        const data = await response.json();

        const result = data.results?.find(track =>
            track.artistName?.toLowerCase() === metadata.artist_name.toLowerCase() &&
            track.trackName?.toLowerCase() === metadata.track_name.toLowerCase()
        ) || data.results?.[0];

        const image = result?.artworkUrl100?.replace(
            "100x100bb",
            "600x600bb"
        ) || "";

        artworkCache.set(cacheKey, image);

        return image;
    } catch (error) {
        console.warn("iTunes artwork lookup failed:", error);
        return "";
    }
}

async function formatTrack(listen, nowPlaying) {
    if (!listen?.track_metadata) return null;

    const metadata = listen.track_metadata;
    const additional = metadata.additional_info || {};
    const mapping = metadata.mbid_mapping || {};

    const image = await getArtwork(metadata);

    const url = getSpotifyTrackUrl(
        additional.spotify_id,
        additional.origin_url,
        mapping.url_rels?.find(link =>
            link.url?.includes("open.spotify.com/track/")
        )?.url
    ) || `https://open.spotify.com/search/${encodeURIComponent(
        `${metadata.artist_name} ${metadata.track_name}`
    )}`;

    return {
        title: metadata.track_name,
        artist: metadata.artist_name,
        url,
        image,
        nowPlaying
    };
}

export async function getSpotifyTrack() {
    const currentResponse = await fetch(
        `${API}/${encodeURIComponent(USERNAME)}/playing-now`
    );

    if (!currentResponse.ok) {
        throw new Error(`ListenBrainz error: ${currentResponse.status}`);
    }

    const current = await currentResponse.json();
    const currentListen = current.payload?.listens?.[0];

    if (currentListen) {
        return formatTrack(currentListen, true);
    }

    const recentResponse = await fetch(
        `${API}/${encodeURIComponent(USERNAME)}/listens?count=1`
    );

    if (!recentResponse.ok) {
        throw new Error(`ListenBrainz error: ${recentResponse.status}`);
    }

    const recent = await recentResponse.json();
    const recentListen = recent.payload?.listens?.[0];

    return recentListen
        ? formatTrack(recentListen, false)
        : null;
}
