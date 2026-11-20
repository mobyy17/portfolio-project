// Halaman Musik (ONGOING). Piringan hitam memakai sampul album lagu yang dipilih,
// suaranya dari pemutar resmi Spotify (iFrame API). Piringan berputar saat lagu benar-benar diputar.
import { animate } from "motion";
import { t } from "../core/i18n.js";
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
// hanya ID track Spotify yang sah (22 karakter base62)
const trackId = (id) => (id && /^[A-Za-z0-9]{22}$/.test(id) ? id : "");
const embedSrc = (id) => `https://open.spotify.com/embed/track/${id}`;
const openUrl = (id) => `https://open.spotify.com/track/${id}`;
const meta = (l) => [l.artis, l.album, l.tahun].filter(Boolean).map(esc).join(" · ");
export function render(data, root) {
    const lagu = (data.musik?.lagu ?? []).filter(l => l && l.judul && trackId(l.spotify));
    if (!lagu.length) {
        root.innerHTML = `<p class="notice">${t("music.none")}</p>`;
        return;
    }
    const first = lagu[0];
    root.innerHTML = `
    <section class="turntable" aria-label="${t("music.player")}">
      <div class="vinyl-wrap" data-reveal="scale">
        <div class="vinyl" tabindex="0" role="img" aria-label="${esc(t("music.vinyl", { title: first.judul }))}">
          <img class="vinyl__label" src="${esc(first.sampul)}" alt="" width="640" height="640">
          <span class="vinyl__hole" aria-hidden="true"></span>
        </div>
        <span class="tonearm" aria-hidden="true"></span>
      </div>

      <div class="deck">
        <h2 class="deck__title" data-reveal>${t("music.list")}</h2>
        <ol class="tracks" data-stagger="80">
          ${lagu.map((l, i) => `
            <li>
              <button class="track" type="button" data-i="${i}" aria-pressed="${i === 0}"
                      aria-label="${esc(t("music.pick", { title: l.judul, artist: l.artis ?? "" }))}">
                <img class="track__cover" src="${esc(l.sampul)}" alt="" width="72" height="72" loading="lazy">
                <span class="track__text">
                  <span class="track__title">${esc(l.judul)}</span>
                  <span class="track__meta">${meta(l)}</span>
                </span>
              </button>
            </li>`).join("")}
        </ol>
        <div class="player" data-reveal>
          <div id="spotify-player">
            <a class="btn" href="${openUrl(trackId(first.spotify))}" target="_blank" rel="noopener noreferrer">${t("music.open")}</a>
          </div>
        </div>
      </div>
    </section>`;
    mountTurntable(root, lagu);
}
function mountTurntable(root, lagu) {
    const wrap = root.querySelector(".vinyl-wrap");
    const vinyl = root.querySelector(".vinyl");
    const label = root.querySelector(".vinyl__label");
    const buttons = [...root.querySelectorAll(".track")];
    const slot = root.querySelector("#spotify-player");
    let playing = false;
    let angle = 0, speed = 0, idx = 0;
    const BASE = 1.2; // derajat per frame saat lagu diputar
    function setPlaying(p) {
        playing = p;
        wrap.classList.toggle("is-playing", p);
    }
    /* ---- pemutar Spotify: iFrame API, dengan cadangan iframe biasa ---- */
    let controller = null;
    let fallback = null;
    function plainIframe(id) {
        if (!fallback) {
            fallback = document.createElement("iframe");
            fallback.title = "Spotify";
            fallback.height = "152";
            fallback.loading = "lazy";
            fallback.allow = "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
            slot.replaceChildren(fallback);
        }
        fallback.src = embedSrc(id);
    }
    const timer = setTimeout(() => { if (!controller)
        plainIframe(trackId(lagu[idx].spotify)); }, 5000);
    window.onSpotifyIframeApiReady = api => {
        if (fallback)
            return;
        api.createController(slot, { uri: `spotify:track:${trackId(lagu[0].spotify)}`, width: "100%", height: 152 }, c => {
            clearTimeout(timer);
            controller = c;
            c.addListener("playback_update", e => setPlaying(!e.data.isPaused));
        });
    };
    const s = document.createElement("script");
    s.src = "https://open.spotify.com/embed/iframe-api/v1";
    s.async = true;
    s.onerror = () => { clearTimeout(timer); plainIframe(trackId(lagu[idx].spotify)); };
    document.head.append(s);
    /* ---- pilih lagu: sampul di piringan & pemutar ikut berganti ---- */
    buttons.forEach(b => b.addEventListener("click", async () => {
        const i = Number(b.dataset.i);
        if (i === idx)
            return;
        idx = i;
        const l = lagu[i];
        buttons.forEach(x => x.setAttribute("aria-pressed", String(x === b)));
        vinyl.setAttribute("aria-label", t("music.vinyl", { title: l.judul }));
        speed += 24; // piringan "terlempar" sedikit saat ganti lagu
        if (!reduce)
            await animate(label, { opacity: 0, scale: 0.9 }, { duration: 0.18 });
        label.src = l.sampul ?? "";
        if (!reduce)
            animate(label, { opacity: [0, 1], scale: [0.9, 1] }, { duration: 0.3 });
        const id = trackId(l.spotify);
        if (controller)
            controller.loadUri(`spotify:track:${id}`);
        else
            plainIframe(id);
        setPlaying(false);
    }));
    /* ---- piringan: berputar saat lagu jalan + bisa diseret (scratch) dengan inersia ---- */
    let dragging = false, lastA = 0, lastT = 0;
    const pointerAngle = (e) => {
        const r = vinyl.getBoundingClientRect();
        return (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI;
    };
    vinyl.addEventListener("pointerdown", e => {
        dragging = true;
        lastA = pointerAngle(e);
        lastT = performance.now();
        vinyl.setPointerCapture(e.pointerId);
        vinyl.classList.add("is-scratching");
    });
    vinyl.addEventListener("pointermove", e => {
        if (!dragging)
            return;
        const a = pointerAngle(e);
        let d = a - lastA;
        if (d > 180)
            d -= 360;
        if (d < -180)
            d += 360;
        const now = performance.now();
        speed = (d / Math.max(1, now - lastT)) * 16;
        angle += d;
        lastA = a;
        lastT = now;
    });
    const end = () => { dragging = false; vinyl.classList.remove("is-scratching"); };
    vinyl.addEventListener("pointerup", end);
    vinyl.addEventListener("pointercancel", end);
    // keyboard: panah kiri/kanan memutar manual
    vinyl.addEventListener("keydown", e => {
        if (e.key === "ArrowRight") {
            speed += 10;
            e.preventDefault();
        }
        if (e.key === "ArrowLeft") {
            speed -= 10;
            e.preventDefault();
        }
    });
    const frame = () => {
        if (!dragging) {
            const cruise = playing && !reduce ? BASE : 0;
            speed += (cruise - speed) * 0.04;
            angle += speed;
        }
        vinyl.style.transform = `rotate(${angle}deg)`;
        if (vinyl.isConnected)
            requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
}
