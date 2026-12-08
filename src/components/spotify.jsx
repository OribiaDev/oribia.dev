
import { useEffect, useState } from "react";
import { getSpotifyTrack } from "../utils/spotify";

const Spotify = () => {
    const [artist, setArtist] = useState();
    const [title, setTitle] = useState();
    const [url, setURL] = useState();
    const [image, setImage] = useState();
    const [nowPlaying, setNowPlaying] = useState(false);

    useEffect(() => {
        let active = true;

        const fetchTrack = async () => {
            try {
                const track = await getSpotifyTrack();

                if (!active || !track) return;

                setArtist(track.artist);
                setTitle(track.title);
                setURL(track.url);
                setImage(track.image);
                setNowPlaying(track.nowPlaying);
            } catch (error) {
                console.error("ListenBrainz error:", error);
            }
        };

        fetchTrack();

        const interval = setInterval(fetchTrack, 20000);

        return () => {
            active = false;
            clearInterval(interval);
        };
    }, []);

    const loading = !title;
    const spotifyURL = url || "#";
    const artwork = image || "/util/not-playing.png";

    return (
        <div className="spotifyContainer">
            <div className="trackArtworkContainer">
                <div className={`artworkPlaceholder ${loading ? "visible" : ""}`}></div>
                <a
                    href={spotifyURL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={loading ? "hiddenContent" : "loadedContent"}
                >
                    {!loading && (
                        <img
                            src={artwork}
                            className="trackArtwork"
                            alt=""
                        />
                    )}
                </a>
            </div>

            <div className="trackInfoContainer">
                <div className="listeningToo">
                    {loading
                        ? "Loading..."
                        : nowPlaying
                            ? "Currently listening to.."
                            : "Last listened to.."}
                </div>

                <div className="infoContainer">
                    <div className={`trackName ${loading ? "loadingText" : "textLoaded"}`}>
                        <a
                            href={spotifyURL}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            {title}
                        </a>
                    </div>

                    <div className={`artist ${loading ? "loadingText" : "textLoaded"}`}>
                        <a
                            href={spotifyURL}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            {artist}
                        </a>
                    </div>
                </div>

                <div className="spotifyinfo">
                    <img
                        src="/util/SpotifyLogo.png"
                        className="spotifyLogo"
                        alt="Spotify"
                    />
                </div>
            </div>
        </div>
    );
};

export default Spotify;
