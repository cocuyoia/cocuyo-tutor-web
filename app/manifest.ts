import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Cocuyo",
    short_name: "Cocuyo",
    description: "Tutor de matemáticas que funciona dentro del navegador, también sin conexión.",
    start_url: "/tutor",
    display: "standalone",
    background_color: "#0d1726",
    theme_color: "#0d1726",
    icons: [{ src: "/favicon.ico", sizes: "any", type: "image/x-icon" }],
  };
}
