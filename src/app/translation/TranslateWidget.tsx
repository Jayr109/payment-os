"use client";

import { useEffect, useRef } from "react";

interface TranslateWidgetProps {
  className?: string;
}

export default function TranslateWidget({ className }: TranslateWidgetProps) {
  const initializedRef = useRef(false);

  useEffect(() => {
    if (initializedRef.current) return;

    const initTranslate = () => {
      if (window.google?.translate?.TranslateElement && !initializedRef.current) {
        new window.google.translate.TranslateElement(
          {
            pageLanguage: "en",
            autoDisplay: false,
          },
          "google_translate_element"
        );
        initializedRef.current = true;
      }
    };

    if (window.google?.translate?.TranslateElement) {
      initTranslate();
    } else {
      const checkInterval = setInterval(() => {
        if (window.google?.translate?.TranslateElement) {
          initTranslate();
          clearInterval(checkInterval);
        }
      }, 100);

      setTimeout(() => clearInterval(checkInterval), 10000);
    }
  }, []);

  return (
    <div id="google_translate_element" className={className} suppressHydrationWarning />
  );
}
