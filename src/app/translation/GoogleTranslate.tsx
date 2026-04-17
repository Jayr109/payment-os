"use client";

import Script from "next/script";
import { useCallback } from "react";

export default function GoogleTranslate() {
  const handleScriptLoad = useCallback(() => {
    window.googleTranslateElementInit = () => {
      // Initialize will be called by TranslateWidget
    };

    if (window.google?.translate?.TranslateElement) {
      // Already loaded
    }
  }, []);

  return (
    <Script
      src="https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit"
      strategy="afterInteractive"
      onLoad={handleScriptLoad}
    />
  );
}