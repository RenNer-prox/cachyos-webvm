// OPFS block-file worker. Sync access handles are available in dedicated workers.
let handle = null;
self.onmessage = async ({ data }) => {
  const { id, type, offset = 0, size, bytes } = data ?? {};
  try {
    if (type === "open") {
      const root = await navigator.storage.getDirectory();
      const file = await root.getFileHandle("arch-root.img", { create: true });
      handle = await file.createSyncAccessHandle();
      self.postMessage({ id, ok: true, size: handle.getSize() });
      return;
    }
    if (!handle) throw new Error("Disk is not open.");
    if (type === "read") {
      const buffer = new ArrayBuffer(size);
      const read = handle.read(new Uint8Array(buffer), { at: offset });
      self.postMessage({ id, ok: true, read, buffer }, [buffer]);
      return;
    }
    if (type === "write") {
      const written = handle.write(new Uint8Array(bytes), { at: offset });
      handle.flush();
      self.postMessage({ id, ok: true, written });
      return;
    }
    if (type === "truncate") {
      handle.truncate(size);
      handle.flush();
      self.postMessage({ id, ok: true, size: handle.getSize() });
      return;
    }
    if (type === "close") {
      handle.flush(); handle.close(); handle = null;
      self.postMessage({ id, ok: true });
      return;
    }
    throw new Error("Unknown OPFS worker command.");
  } catch (error) {
    self.postMessage({ id, ok: false, error: error?.message ?? String(error) });
  }
};
