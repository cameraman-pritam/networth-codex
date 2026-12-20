let cached = null;
let loading = null;

export async function getWasmEngine() {
  if (cached) return cached;
  if (!loading) {
    // build runtime url so vite dev doesn't reject importing from /public
    const url = `${window.location.origin}/wasm/networth_wasm.js`;
    loading = import(/* @vite-ignore */ url)
      .then((mod) => mod.default())
      .then((eng) => {
        cached = eng;
        return eng;
      })
      .catch((err) => {
        loading = null;
        throw err;
      });
  }
  return loading;
}
