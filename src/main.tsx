import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./styles/global.css";
import "./styles/nueva-gui.css";
import "./styles/nueva-gui/system.css";
import "./styles/nueva-gui/internal-platform.css";
import "./styles/nueva-gui/public-story-events.css";
import "./styles/nueva-gui/public-community.css";
import { installChunkRecovery } from "./lib/chunk-recovery";

installChunkRecovery();
createRoot(document.getElementById("root")!).render(<App />);
