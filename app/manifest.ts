import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CityEye",
    short_name: "CityEye",
    description: "Report everyday city problems and follow them until they’re fixed.",
    start_url: "/",
    display: "standalone",
    background_color: "#fbfcf8",
    theme_color: "#2b7055",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
