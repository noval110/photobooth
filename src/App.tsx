import { useEffect, useRef } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { Compass } from "lucide-react";
import { LinkButton } from "./components/common/Button";
import { EmptyState } from "./components/common/StatePanel";
import { BoothPage } from "./pages/BoothPage";
import { CustomTemplatePage } from "./pages/CustomTemplatePage";
import { EditorPage } from "./pages/EditorPage";
import { HomePage } from "./pages/HomePage";
import { ResultPage } from "./pages/ResultPage";
import { TemplatePage } from "./pages/TemplatePage";

/**
 * Scroll to top on route change (or to the #hash target), and move focus to the
 * new page's heading so keyboard and screen-reader users keep their place after
 * the View Transition swaps the page.
 */
function ScrollManager() {
  const { pathname, hash } = useLocation();
  const firstRender = useRef(true);
  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.slice(1));
      if (el) {
        const smooth = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
        el.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
        return;
      }
    }
    window.scrollTo({ top: 0 });
  }, [pathname, hash]);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const heading = document.querySelector<HTMLElement>("main h1");
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }, [pathname]);
  return null;
}

const TITLES: Record<string, string> = {
  "/": "AngelicaStudio — Capture your moments, create your memories.",
  "/templates": "Choose a template · AngelicaStudio",
  "/custom": "Your own template · AngelicaStudio",
  "/booth": "Camera Studio · AngelicaStudio",
  "/editor": "Editor · AngelicaStudio",
  "/result": "Your photo · AngelicaStudio",
};

function NotFound() {
  return (
    <div className="flex min-h-dvh items-center justify-center px-4">
      <EmptyState
        icon={<Compass className="size-5" />}
        title="This page wandered off"
        description="The link may be broken. Let's get you back to the booth."
        actions={<LinkButton to="/">Back to home</LinkButton>}
      />
    </div>
  );
}

export default function App() {
  const location = useLocation();
  useEffect(() => {
    document.title = TITLES[location.pathname] ?? "AngelicaStudio";
  }, [location.pathname]);

  return (
    <>
      <ScrollManager />
      <Routes location={location}>
          <Route path="/" element={<HomePage />} />
          <Route path="/templates" element={<TemplatePage />} />
          <Route path="/custom" element={<CustomTemplatePage />} />
          <Route path="/booth" element={<BoothPage />} />
          <Route path="/editor" element={<EditorPage />} />
          <Route path="/result" element={<ResultPage />} />
          <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}
