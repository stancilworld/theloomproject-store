import type { MetadataRoute } from "next"

// The web app manifest: the name, colours and icons used when the site is added to a phone's
// home screen.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "The Loom Project",
    short_name: "Loom",
    description: "Woven furniture & objects, made by hand in India.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    categories: ["shopping", "lifestyle"],
    icons: [
      { src: "/app/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/app/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/app/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  }
}
