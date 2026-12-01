# Architecture rules

- Keep the visual control workspace in `src/components/workspace`; it reads existing application state without simulating backend activity, so presentation changes do not alter agent execution.
- Serve the control workspace at `/` and `/index`, and preserve the original conversation entry at `/chat`, so existing functional spaces remain accessible.
- Render the reference-inspired office artwork on a Three.js plane with bounded camera parallax and separate interactive overlays; keep a static artwork fallback for unavailable WebGL and respect reduced motion.