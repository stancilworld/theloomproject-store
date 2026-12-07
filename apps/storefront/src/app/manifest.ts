import type { MetadataRoute } from "next"

// The web app manifest: what Android (and "Install app" in Chrome) uses. Installed, the site
// opens on Play in app mode (?source=app): chess first, the shop kept in the background.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/play?source=app",
    name: "The Loom Project",
    short_name: "Loom Project",
    description: "Play chess online: rated games, puzzles, tournaments and friends.",
    start_url: "/play?source=app",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#1b1b1b",
    theme_color: "#1b1b1b",
    categories: ["games", "sports", "education"],
    icons: [
      { src: "/app/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/app/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/app/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  }
}
