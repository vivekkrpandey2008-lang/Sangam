import tw from "@tailwindcss/vite";
export default {
  resolve: { alias: { "@": import.meta.dirname } },
  base: "./",
  plugins: [tw()],
  build: {
    rollupOptions: { input: { main: "index.html", island: "island.html" } },
    target: "chrome105",
  },
};
