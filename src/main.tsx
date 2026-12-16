import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

// Fonts are bundled locally (no third-party font requests). Browsers only
// download a face when it's actually used, so unused caption fonts cost nothing.
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/inter";
import "@fontsource/caveat/600.css";
import "@fontsource/dm-serif-display/400.css";
import "@fontsource/space-mono/400.css";
import "@fontsource/space-mono/700.css";
import "@fontsource/bangers/400.css";
import "@fontsource/bungee/400.css";
import "@fontsource/press-start-2p/400.css";
import "./index.css";

import App from "./App";
import { ToastProvider } from "./components/common/Toast";
import { BoothProvider } from "./context/BoothContext";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <BoothProvider>
        <ToastProvider>
          <App />
        </ToastProvider>
      </BoothProvider>
    </BrowserRouter>
  </StrictMode>,
);
