
import { useState, useEffect, useRef } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faThumbsUp } from "@fortawesome/free-solid-svg-icons";
import "./App.css";

function App() {
  
  const [photos, setPhotos] = useState([]);

  
  const [page, setPage] = useState(1);

  
  const [loading, setLoading] = useState(false);

  
  const [likes, setLikes] = useState({});

  
  const [hasMore, setHasMore] = useState(true);

  
  const [error, setError] = useState("");

  
  const [retryCount, setRetryCount] = useState(0);

  
  const loadingRef = useRef(false);

 
  const hasMoreRef = useRef(true);

  
  const observerRef = useRef(null);

  
  useEffect(() => {
    const controller = new AbortController();

    const fetchPhotos = async () => {
      loadingRef.current = true;
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `https://picsum.photos/v2/list?page=${page}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error("Unable to fetch photos");
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
          throw new Error("Invalid API response");
        }

        
        setPhotos((previousPhotos) => {
          const existingIds = new Set(
            previousPhotos.map((photo) => photo.id)
          );

          const newPhotos = data.filter(
            (photo) => !existingIds.has(photo.id)
          );

          return [...previousPhotos, ...newPhotos];
        });

        // Check whether the API returned more photos
        const moreAvailable = data.length > 0;

        hasMoreRef.current = moreAvailable;
        setHasMore(moreAvailable);

      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("Error fetching photos:", err);
          setError("Failed to load photos. Please try again.");
        }
      } finally {
        if (!controller.signal.aborted) {
          loadingRef.current = false;
          setLoading(false);
        }
      }
    };

    fetchPhotos();

    return () => {
      controller.abort();
    };
  }, [page, retryCount]);

  
  useEffect(() => {
    const currentElement = observerRef.current;

    if (!currentElement) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];

        if (
          entry.isIntersecting &&
          !loadingRef.current &&
          hasMoreRef.current
        ) {
          
          loadingRef.current = true;

         
          setPage((previousPage) => previousPage + 1);
        }
      },
      {
        root: null,
        rootMargin: "200px",
        threshold: 0,
      }
    );

    observer.observe(currentElement);

    return () => {
      observer.disconnect();
    };
  }, []);

  
  const handleLike = (photoId) => {
    setLikes((previousLikes) => ({
      ...previousLikes,
      [photoId]: (previousLikes[photoId] || 0) + 1,
    }));
  };

  
  const handleRetry = () => {
    setRetryCount((previousCount) => previousCount + 1);
  };

  return (
    <div className="app">

      {/* Page Header */}
      <header className="header">
        <h1>Photo Gallery</h1>
      </header>

      {/* Photos */}
      <main className="gallery">

        {photos.map((photo) => (
          <article className="photo-card" key={photo.id}>

            {/* Photo Image */}
            <img
              src={photo.download_url}
              alt={`Photograph by ${photo.author}`}
              className="photo-image"
              loading="lazy"
            />

            {/* Author and Like Button */}
            <div className="photo-details">

              <p className="author">
                Photo by <strong>{photo.author}</strong>
              </p>

              <button
                className="like-button"
                onClick={() => handleLike(photo.id)}
                aria-label={`Like photo by ${photo.author}`}
                title="Like this photo"
              >
                <FontAwesomeIcon icon={faThumbsUp} />
                <span>{likes[photo.id] || 0}</span>
              </button>

            </div>

          </article>
        ))}

      </main>

      {/* Loading Indicator */}
      {loading && (
        <div className="loading">
          <div className="spinner"></div>
          <p>Loading photos...</p>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="error">
          <p>{error}</p>
          <button onClick={handleRetry}>Try Again</button>
        </div>
      )}

      {/* End of Gallery */}
      {!hasMore && photos.length > 0 && (
        <p className="end-message">
          You have reached the end of the gallery!
        </p>
      )}

      {/* Element observed for infinite scrolling */}
      <div ref={observerRef} className="observer"></div>

    </div>
  );
}

export default App;
