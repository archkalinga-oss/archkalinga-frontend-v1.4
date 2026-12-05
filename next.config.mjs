const nextConfig = {
  output: "standalone",
  distDir:
    process.env.NEXT_DIST_DIR ??
    (process.env.NODE_ENV === "development" ? ".next-dev" : ".next"),
};
export default nextConfig;
