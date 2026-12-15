import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Cocuyo",
    short_name: "Cocuyo",
    description: "Tutor escolar de 1.º a 11.º que funciona en el navegador, también sin conexión.",
    start_url: "/tutor",
    display: "standalone",
    background_color: "#0d1726",
    theme_color: "#0d1726",
    icons: [{ src: "/favicon.ico", sizes: "any", type: "image/x-icon" }],
  };
}
