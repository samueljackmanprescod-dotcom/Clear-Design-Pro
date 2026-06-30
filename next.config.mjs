/** @type {import('next').NextConfig} */
const nextConfig = {
  // The hero/testimonial animations drive the DOM imperatively, so we keep
  // a single effect run (Strict Mode double-invokes effects in dev).
  reactStrictMode: false,
};

export default nextConfig;
