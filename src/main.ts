import { createSSRApp } from "vue";
import App from "./App.vue";

// #ifdef H5
// 跨版本发布后自动恢复失效路由分包（解决旧页面点击跳转 Chunk 404 报错）
if (typeof window !== "undefined") {
  const tryReloadOnStaleChunk = (errMsg: string) => {
    if (
      /Failed to fetch dynamically imported module|Importing a module script failed|ChunkLoadError|Unable to preload CSS|Loading chunk/i.test(
        errMsg
      )
    ) {
      try {
        const key = "app_chunk_reload_ts";
        const now = Date.now();
        const last = Number(sessionStorage.getItem(key) || "0");
        if (now - last > 10000) {
          sessionStorage.setItem(key, String(now));
          window.location.reload();
        }
      } catch {
        window.location.reload();
      }
    }
  };

  window.addEventListener("vite:preloadError", (event: any) => {
    if (event && typeof event.preventDefault === "function") {
      event.preventDefault();
    }
    tryReloadOnStaleChunk("vite:preloadError ChunkLoadError");
  });

  window.addEventListener("unhandledrejection", (event: PromiseRejectionEvent) => {
    const reason = event?.reason;
    const msg =
      typeof reason === "string"
        ? reason
        : reason?.message || reason?.toString?.() || "";
    tryReloadOnStaleChunk(msg);
  });
}
// #endif

export function createApp() {
  const app = createSSRApp(App);
  return {
    app,
  };
}
