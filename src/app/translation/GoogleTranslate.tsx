"use client";

import Script from "next/script";
import { useCallback } from "react";

export default function GoogleTranslate() {
  const handleScriptLoad = useCallback(() => {
    window.googleTranslateElementInit = () => {
      new window.google.translate.TranslateElement(
        {
          pageLanguage: "en",
          autoDisplay: false,
        },
        "google_translate_element"
      );
    };

    if (window.google?.translate?.TranslateElement) {
      window.googleTranslateElementInit();
    }
  }, []);

  return (
    <>
      <div id="google_translate_element" suppressHydrationWarning />
      <Script
        src="https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit"
        strategy="afterInteractive"
        onLoad={handleScriptLoad}
      />
    </>
  );
}