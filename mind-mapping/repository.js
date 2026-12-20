import { openDB } from "idb";
import { graphSchema, key } from "../functions/map-schema.js";
import { uid } from "./graph.js";
export async function repository(cloud, course) {
  const local = !cloud.user,
    actor = cloud.user?.uid || "local",
    owner = cloud.owner || "local";
  const scope = key.parse(course.bankId),
    prefix = owner + "/" + scope + "/",
    base = "studios/" + owner + "/mapCourses/" + scope;
  const db = await openDB("studio-maps", 1, {
    upgrade(db) {
      for (const s of ["maps", "versions", "assets", "pending"])
        db.createObjectStore(s);
    },
  });
  const range = (p) => IDBKeyRange.bound(p, p + "\uffff");
  let fs, store, call;
  if (!local) {
    fs = await import("firebase/firestore");
    store = fs.getFirestore();
    const { getFunctions, httpsCallable } = await import("firebase/functions");
    call = async (name, data) => {
      const result = await httpsCallable(getFunctions(), name, {
        timeout: 120000,
      })({ ...data, scope, owner });
      return result.data;
    };
  }
  const read = async (id, version) => {
    const path =
      "maps/" + key.parse(id) + (version ? "/versions/" + Number(version) : "");
    const record = local
      ? await db.get(
          version ? "versions" : "maps",
          prefix + id + (version ? "/" + version : ""),
        )
      : (await fs.getDoc(fs.doc(store, base + "/" + path))).data();
    if (!record) throw Error("Map unavailable or removed.");
    if (!local && record.parts) {
      const parts = await Promise.all(
        Array.from({ length: record.parts }, (_, i) =>
          fs.getDoc(
            fs.doc(
              store,
              base + "/maps/" + id + "/blocks/" + record.version + "_" + i,
            ),
          ),
        ),
      );
      if (parts.some((p) => !p.exists()))
        throw Error("Map changed during loading. Reopen it.");
      record.body = parts.map((p) => p.data().text).join("");
    }
    return { ...record, graph: graphSchema.parse(JSON.parse(record.body)) };
  };
  const channel = new BroadcastChannel("maps:" + prefix);
  const pendingKey = (id) => actor + "/" + prefix + id;
  const urls = new Map();
  async function asset(id) {
    key.parse(id);
    if (!urls.has(id))
      urls.set(
        id,
        (async () => {
          let blob;
          if (local) blob = await db.get("assets", prefix + id);
          else {
            const { getBlob, getStorage, ref } =
              await import("firebase/storage");
            blob = await getBlob(
              ref(getStorage(), base + "/assets/" + id),
              6 * 1024 * 1024,
            );
          }
          if (!blob) throw Error("Image unavailable.");
          return URL.createObjectURL(blob);
        })(),
      );
    return urls.get(id);
  }
  return {
    local,
    actor,
    base,
    call,
    asset,
    scope,
    async role() {
      if (local || actor === owner) return "Owner";
      const grant = (
        await fs.getDoc(fs.doc(store, base + "/access/" + actor))
      ).data();
      return cloud.role === "Editor" && grant?.role === "Editor"
        ? "Editor"
        : "Viewer";
    },
    presence(id, report) {
      if (local) return () => {};
      const group = fs.collection(
        store,
        base + "/maps/" + key.parse(id) + "/presence",
      );
      const me = fs.doc(group, actor);
      const beat = () =>
        fs.setDoc(me, { at: fs.serverTimestamp() }).catch(() => {});
      let users = [];
      const count = () =>
        report(
          users.filter(
            (r) =>
              r.id !== actor && r.data().at?.toMillis() > Date.now() - 95000,
          ).length,
        );
      const off = fs.onSnapshot(
        group,
        (s) => {
          users = s.docs;
          count();
        },
        () => report(0),
      );
      beat();
      const timer = setInterval(() => {
        beat();
        count();
      }, 40000);
      return () => {
        off();
        clearInterval(timer);
        fs.deleteDoc(me).catch(() => {});
        report(0);
      };
    },
    async image(blob) {
      const digest = await crypto.subtle.digest(
        "SHA-256",
        await blob.arrayBuffer(),
      );
      const id = Array.from(new Uint8Array(digest), (n) =>
        n.toString(16).padStart(2, "0"),
      ).join("");
      if (local) await db.put("assets", blob, prefix + id);
      else {
        const { ref, getStorage, uploadBytes, getMetadata } =
          await import("firebase/storage");
        const asset = ref(getStorage(), base + "/assets/" + id);
        try {
          await getMetadata(asset);
        } catch (e) {
          if (e.code !== "storage/object-not-found") throw e;
          await uploadBytes(asset, blob, { contentType: "image/webp" });
        }
      }
      return id;
    },
    async pdf(file, id) {
      if (!local) {
        const { ref, getStorage, uploadBytes } =
          await import("firebase/storage");
        await uploadBytes(
          ref(getStorage(), base + "/documents/" + key.parse(id)),
          file,
          { contentType: "application/pdf" },
        );
      }
    },
    close() {
      channel.close();
      for (const url of urls.values())
        url.then(URL.revokeObjectURL).catch(() => {});
      db.close();
    },
    read,
    async list(id) {
      const path = id ? "maps/" + key.parse(id) + "/versions" : "catalog";
      const rows = local
        ? await db.getAll(
            id ? "versions" : "maps",
            range(prefix + (id ? id + "/" : "")),
          )
        : [];
      if (!local) {
        let last;
        do {
          const page = await fs.getDocs(
            fs.query(
              fs.collection(store, base + "/" + path),
              fs.orderBy("updated", "desc"),
              ...(last ? [fs.startAfter(last)] : []),
              fs.limit(50),
            ),
          );
          rows.push(...page.docs.map((d) => d.data()));
          last = page.size === 50 ? page.docs.at(-1) : null;
        } while (last);
      }
      return rows
        .map(({ body, ...r }) => r)
        .sort((a, b) => b.updated - a.updated);
    },
    watch(id, cb, fail) {
      if (local) {
        channel.onmessage = (e) => {
          if (e.data.id === id) cb(e.data);
        };
        return () => (channel.onmessage = null);
      }
      return fs.onSnapshot(
        fs.doc(store, base + "/catalog/" + key.parse(id)),
        (s) => {
          if (s.exists()) cb(s.data());
          else cb({ deleted: true });
        },
        fail,
      );
    },
    pending: () => db.getAll("pending", range(actor + "/" + prefix)),
    forget: (id) => db.delete("pending", pendingKey(id)),
    async save(id, version, graph, checkpoint = "", status = "draft") {
      key.parse(id);
      const body = JSON.stringify(graphSchema.parse(graph));
      const data = { id, version, body, checkpoint, status };
      if (!local) {
        await db.put("pending", data, pendingKey(id));
        const result = await call("writeMindMap", data);
        await db.delete("pending", pendingKey(id));
        return result;
      }
      const tx = db.transaction(["maps", "versions"], "readwrite"),
        maps = tx.objectStore("maps"),
        prior = await maps.get(prefix + id);
      if ((prior?.version || 0) !== version)
        throw Error("Map changed in another tab. Save a copy or reopen.");
      const row = {
        id,
        title: graph.nodes[0].title,
        updated: Date.now(),
        created: prior?.created || Date.now(),
        by: actor,
        version: version + 1,
        status,
        count: graph.nodes.length,
        folder: graph.folder || "",
        template: !!graph.template,
        archived: !!graph.archived,
        preview: graph.nodes
          .slice(0, 14)
          .map((n) => ({ x: n.x, y: n.y, color: n.color || "#2655ee" })),
        search: graph.nodes
          .map((n) => [n.title, n.tags].join(" "))
          .join(" ")
          .slice(0, 4000),
      };
      if (checkpoint && prior)
        await tx
          .objectStore("versions")
          .put({ ...prior, checkpoint }, prefix + id + "/" + version);
      await maps.put({ ...row, body }, prefix + id);
      await tx.done;
      channel.postMessage(row);
      return row;
    },
    async delete(id, version) {
      key.parse(id);
      if (!local) return call("writeMindMap", { id, version, remove: true });
      const tx = db.transaction(["maps", "versions"], "readwrite"),
        maps = tx.objectStore("maps");
      if ((await maps.get(prefix + id))?.version !== version)
        throw Error("Revision changed.");
      await maps.delete(prefix + id);
      await tx.objectStore("versions").delete(range(prefix + id + "/"));
      await tx.done;
      channel.postMessage({ id, deleted: true });
    },
    async job(request, progress, signal) {
      if (local)
        throw Error(
          "AI requires Google sign-in and configured Firebase Functions. Manual editing is available locally.",
        );
      const id = uid();
      await call("queueMapAI", { id, ...request });
      return new Promise((resolve, reject) => {
        const stop = () => {
          off();
          clearTimeout(timer);
          signal.removeEventListener("abort", cancel);
        };
        const cancel = () => {
          stop();
          call("queueMapAI", { id, cancel: true }).catch(() => {});
          reject(Error("Generation cancelled."));
        };
        const timer = setTimeout(cancel, 360000);
        const off = fs.onSnapshot(
          fs.doc(store, base + "/generation/" + id),
          (s) => {
            const row = s.data();
            if (!row) return;
            progress(row.status);
            if (row.status === "completed") {
              stop();
              resolve(JSON.parse(row.result));
            }
            if (["failed", "cancelled"].includes(row.status)) {
              stop();
              reject(Error(row.error || row.status));
            }
          },
          (err) => {
            stop();
            reject(err);
          },
        );
        signal.addEventListener("abort", cancel, { once: true });
        if (signal.aborted) cancel();
      });
    },
  };
}
