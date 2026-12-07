// Barra lateral contraída (solo íconos): la elige cada persona y se recuerda en su navegador.
// Si no hay almacenamiento, queda abierta.
import { useEffect, useSyncExternalStore } from "react";

const CLAVE_BARRA = "ewb.barraContraida";

function leerBarra() { try { return window.localStorage.getItem(CLAVE_BARRA) === "1"; } catch { return false; } }
function suscribirBarra(aviso: () => void) {
  window.addEventListener("storage", aviso);
  window.addEventListener(CLAVE_BARRA, aviso);
  return () => { window.removeEventListener("storage", aviso); window.removeEventListener(CLAVE_BARRA, aviso); };
}
function alternarBarra() {
  try { window.localStorage.setItem(CLAVE_BARRA, leerBarra() ? "0" : "1"); } catch { /* sin almacenamiento */ }
  window.dispatchEvent(new Event(CLAVE_BARRA));
}

/** Devuelve [contraída, alternar]. Atajo: Ctrl + B (⌘ + B en Mac) contrae o abre la barra */
export function useBarraLateral(): [boolean, () => void] {
  const contraida = useSyncExternalStore(suscribirBarra, leerBarra, () => false);
  useEffect(() => {
    const atajo = (e: KeyboardEvent) => {
      const escribiendo = (e.target as HTMLElement)?.closest?.("input, textarea, select, [contenteditable=true]");
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b" && !escribiendo) {
        e.preventDefault();
        alternarBarra();
      }
    };
    window.addEventListener("keydown", atajo);
    return () => window.removeEventListener("keydown", atajo);
  }, []);
  return [contraida, alternarBarra];
}
