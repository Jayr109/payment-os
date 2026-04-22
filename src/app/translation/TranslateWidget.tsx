"use client";

import { useEffect } from "react";

// Check whether GT has already attached its dropdown to the current container.
// Using a DOM check instead of a global flag so that navigating to a new page
// (which mounts a fresh #google_translate_element div) triggers re-initialization,
// while remounts on the same page (where the combo is already inside the div) skip it.
function widgetIsAttached() {
  return !!document.getElementById("google_translate_element")?.querySelector(".goog-te-combo");
}

export default function TranslateWidget({ className }: { className?: string }) {
  useEffect(() => {
    // Define noop early so the GT script doesn't throw if it fires before this runs
    if (!window.googleTranslateElementInit) {
      window.googleTranslateElementInit = () => {};
    }

    if (widgetIsAttached()) return;

    function init() {
      if (!widgetIsAttached() && window.google?.translate?.TranslateElement) {
        new window.google.translate.TranslateElement(
          { pageLanguage: "en", autoDisplay: false },
          "google_translate_element"
        );
      }
    }

    if (window.google?.translate?.TranslateElement) {
      init();
      return;
    }

    const interval = setInterval(() => {
      if (window.google?.translate?.TranslateElement) {
        clearInterval(interval);
        clearTimeout(timeout);
        init();
      }
    }, 100);

    const timeout = setTimeout(() => clearInterval(interval), 10000);

    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, []);

  return (
    <div id="google_translate_element" className={className} suppressHydrationWarning />
  );
}
