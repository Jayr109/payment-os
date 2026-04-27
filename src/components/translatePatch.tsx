"use client";
import { useEffect } from "react";

export default function TranslatePatch() {
  useEffect(() => {
    if (typeof Node !== "function" || !Node.prototype) return;

    const origRemove = Node.prototype.removeChild;
    Node.prototype.removeChild = function <T extends Node>(child: T): T {
      if (child.parentNode !== this) return child;
      return origRemove.call(this, child) as T;
    };

    const origInsert = Node.prototype.insertBefore;
    Node.prototype.insertBefore = function <T extends Node>(newNode: T, ref: Node | null): T {
      if (ref && ref.parentNode !== this) return newNode;
      return origInsert.call(this, newNode, ref) as T;
    };
  }, []);

  return null;
}
