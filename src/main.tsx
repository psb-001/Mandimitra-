import "./lib/audioUnlock";
import React from "react";
import ReactDOM from "react-dom/client";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import { BrowserRouter } from "react-router-dom";
import "./index.css";
import "leaflet/dist/leaflet.css";
import "./i18n";
import { SessionProvider } from "./lib/session";
import App from "./app/App";
import OfflineBanner from "./components/OfflineBanner";

const convex = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL as string);

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ConvexProvider client={convex}>
      <SessionProvider>
        <BrowserRouter>
          <OfflineBanner />
          <App />
        </BrowserRouter>
      </SessionProvider>
    </ConvexProvider>
  </React.StrictMode>,
);
