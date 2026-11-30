// Halaman Musik. Pemutar bergaya Spotify yang memutar file MP3 lagu secara penuh:
// kepala playlist (warna diambil dari sampul), daftar lagu, dan bar "sedang diputar".
// Piringan hitam berputar saat lagu jalan; menyeretnya menggulung lagu maju/mundur.
import { animate } from "motion";
import { t } from "../core/i18n.js";
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
// hanya ID track Spotify yang sah (22 karakter base62)
const trackId = (id) => (id && /^[A-Za-z0-9]{22}$/.test(id) ? id : "");
const openUrl = (l) => (trackId(l.spotify) ? `https://open.spotify.com/track/${trackId(l.spotify)}` : "https://open.spotify.com/");
const clock = (s) => {
    if (!isFinite(s) || s < 0)
        return "0:00";
    const m = Math.floor(s / 60);
    return `${m}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
};
const store = {
    get(k) { try {
        return localStorage.getItem(k);
    }
    catch {
        return null;
    } },
    set(k, v) { try {
        localStorage.setItem(k, v);
    }
    catch { /* mode privat */ } },
};
/* ---------- ikon (garis 24px, mengikuti currentColor) ---------- */
const I = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.14v13.72a1 1 0 0 0 1.5.86l11.04-6.86a1 1 0 0 0 0-1.72L9.5 4.28A1 1 0 0 0 8 5.14z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect fill="currentColor" x="6" y="4.5" width="4" height="15" rx="1.2"/><rect fill="currentColor" x="14" y="4.5" width="4" height="15" rx="1.2"/></svg>',
    prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 5a1 1 0 0 1 1 1v4.9l10.5-6.06A1 1 0 0 1 19 5.7v12.6a1 1 0 0 1-1.5.86L7 13.1V18a1 1 0 1 1-2 0V6a1 1 0 0 1 1-1z"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M18 5a1 1 0 0 0-1 1v4.9L6.5 4.84A1 1 0 0 0 5 5.7v12.6a1 1 0 0 0 1.5.86L17 13.1V18a1 1 0 1 0 2 0V6a1 1 0 0 0-1-1z"/></svg>',
    repeat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 2.5 20.5 6 17 9.5"/><path d="M3.5 11.5V10a4 4 0 0 1 4-4h13"/><path d="M7 21.5 3.5 18 7 14.5"/><path d="M20.5 12.5V14a4 4 0 0 1-4 4h-13"/><path d="M12 9.5v5" stroke-width="1.8"/></svg>',
    vol: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor"/><path class="w1" d="M15.5 8.5a5 5 0 0 1 0 7"/><path class="w2" d="M18.5 5.5a9 9 0 0 1 0 13"/><path class="x" d="m16 9.5 5 5m0-5-5 5"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    // logo resmi Spotify (Simple Icons), warna aslinya diatur di CSS
    spotify: '<svg class="logo-spotify" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/></svg>',
};
export function render(data, root) {
    const lagu = (data.musik?.lagu ?? []).filter(l => l && l.judul && l.audio);
    if (!lagu.length) {
        root.innerHTML = `<p class="notice">${t("music.none")}</p>`;
        return;
    }
    const first = lagu[0];
    const meta = (l) => esc(l.artis ?? "");
    root.innerHTML = `
    <section class="sp" aria-label="${t("music.player")}">
      <div class="sp__hero">
        <div class="vinyl-wrap" data-reveal="scale">
          <div class="vinyl" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"
               aria-label="${esc(t("music.vinyl", { title: first.judul }))}">
            <img class="vinyl__label" src="${esc(first.sampul)}" alt="" width="640" height="640">
            <span class="vinyl__hole" aria-hidden="true"></span>
          </div>
          <span class="tonearm" aria-hidden="true"></span>
        </div>

        <div class="sp__info" data-reveal style="--d:120">
          <p class="sp__kind">${t("music.kind")}</p>
          <h2 class="sp__name">${t("music.name")}</h2>
          <p class="sp__meta">
            <img src="assets/icons/logo.svg" alt="" width="24" height="24">
            <b>Rafiif</b><span class="sp__dot" aria-hidden="true"></span><span data-total>${t("music.count", { n: lagu.length, time: "…" })}</span>
          </p>
          <div class="sp__actions">
            <button class="sp-play sp-play--big" type="button" data-act="toggle" aria-label="${t("music.play")}">${I.play}${I.pause}</button>
            <button class="sp-icon" type="button" data-act="repeat" aria-pressed="false" aria-label="${t("music.repeat")}">${I.repeat}</button>
            <a class="sp-open" data-open href="${openUrl(first)}" target="_blank" rel="noopener noreferrer">${I.spotify}<span>${t("music.open")}</span></a>
          </div>
        </div>
      </div>

      <div class="sp__list">
        <div class="sp-row sp-row--head" aria-hidden="true">
          <span class="sp-row__n">#</span>
          <span>${t("music.title")}</span>
          <span class="sp-row__album">${t("music.album")}</span>
          <span class="sp-row__len">${I.clock}</span>
        </div>
        <ol class="sp-tracks" data-stagger="70">
          ${lagu.map((l, i) => `
            <li>
              <button class="sp-row" type="button" data-i="${i}" aria-current="${i === 0}"
                      aria-label="${esc(t("music.pick", { title: l.judul, artist: l.artis ?? "" }))}">
                <span class="sp-row__n"><span class="num">${i + 1}</span><span class="hov">${I.play}</span><span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span></span>
                <span class="sp-row__main">
                  <img src="${esc(l.sampul)}" alt="" width="48" height="48" loading="lazy">
                  <span class="sp-row__text">
                    <span class="sp-row__title">${esc(l.judul)}</span>
                    <span class="sp-row__artist">${meta(l)}</span>
                  </span>
                </span>
                <span class="sp-row__album">${esc(l.album ?? "")}</span>
                <span class="sp-row__len" data-len="${i}">–:––</span>
              </button>
            </li>`).join("")}
        </ol>
      </div>

      <div class="sp-bar" data-reveal>
        <div class="sp-bar__now">
          <img data-now-cover src="${esc(first.sampul)}" alt="" width="56" height="56">
          <div class="sp-bar__text">
            <span class="sr-only">${t("music.now")}:</span>
            <span class="sp-bar__title" data-now-title>${esc(first.judul)}</span>
            <span class="sp-bar__artist" data-now-artist>${meta(first)}</span>
          </div>
        </div>

        <div class="sp-bar__center">
          <div class="sp-bar__controls">
            <button class="sp-icon" type="button" data-act="prev" aria-label="${t("music.prev")}">${I.prev}</button>
            <button class="sp-play" type="button" data-act="toggle" aria-label="${t("music.play")}">${I.play}${I.pause}</button>
            <button class="sp-icon" type="button" data-act="next" aria-label="${t("music.next")}">${I.next}</button>
          </div>
          <div class="sp-bar__seek">
            <span class="sp-time" data-cur>0:00</span>
            <input class="sp-range" data-seek type="range" min="0" max="1000" step="1" value="0" aria-label="${t("music.seek")}">
            <span class="sp-time" data-dur>0:00</span>
          </div>
        </div>

        <div class="sp-bar__vol">
          <button class="sp-icon" type="button" data-act="mute" aria-label="${t("music.mute")}">${I.vol}</button>
          <input class="sp-range sp-range--vol" data-vol type="range" min="0" max="100" step="1" value="80" aria-label="${t("music.volume")}">
        </div>
        <p class="sp-bar__error" data-error role="status" hidden>${t("music.error")}</p>
      </div>

      <audio preload="metadata" src="${esc(first.audio)}"></audio>
    </section>`;
    mountPlayer(root, lagu);
}
function mountPlayer(root, lagu) {
    const $ = (s) => root.querySelector(s);
    const $$ = (s) => [...root.querySelectorAll(s)];
    const section = $(".sp");
    const audio = $("audio");
    const wrap = $(".vinyl-wrap");
    const vinyl = $(".vinyl");
    const label = $(".vinyl__label");
    const rows = $$(".sp-row[data-i]");
    const toggles = $$('[data-act="toggle"]');
    const repeatBtn = $('[data-act="repeat"]');
    const muteBtn = $('[data-act="mute"]');
    const seek = $("[data-seek]");
    const vol = $("[data-vol]");
    const cur = $("[data-cur]"), dur = $("[data-dur]");
    const nowCover = $("[data-now-cover]");
    const nowTitle = $("[data-now-title]"), nowArtist = $("[data-now-artist]");
    const openLink = $("[data-open]");
    const errorEl = $("[data-error]");
    let idx = 0;
    let seeking = false;
    const lengths = lagu.map(() => NaN);
    /* ---- durasi semua lagu (hanya metadata, bukan seluruh file) ---- */
    const totalEl = $("[data-total]");
    const showTotal = () => {
        if (lengths.some(n => !isFinite(n)))
            return;
        const s = lengths.reduce((a, b) => a + b, 0);
        totalEl.textContent = t("music.count", { n: lagu.length, time: t("music.minsec", { m: Math.floor(s / 60), s: Math.round(s % 60) }) });
    };
    lagu.forEach((l, i) => {
        const probe = new Audio();
        probe.preload = "metadata";
        probe.addEventListener("loadedmetadata", () => {
            lengths[i] = probe.duration;
            root.querySelector(`[data-len="${i}"]`).textContent = clock(probe.duration);
            showTotal();
            probe.removeAttribute("src");
        }, { once: true });
        probe.src = l.audio;
    });
    /* ---- warna kepala playlist diambil dari sampul lagu aktif ---- */
    function tintFrom(img) {
        const apply = () => {
            try {
                const c = document.createElement("canvas");
                c.width = c.height = 12;
                const g = c.getContext("2d", { willReadFrequently: true });
                g.drawImage(img, 0, 0, 12, 12);
                const px = g.getImageData(0, 0, 12, 12).data;
                let r = 0, gr = 0, b = 0, n = 0;
                for (let i = 0; i < px.length; i += 4) {
                    // abaikan piksel yang nyaris hitam/putih supaya warnanya tidak pudar
                    const sum = px[i] + px[i + 1] + px[i + 2];
                    if (sum < 60 || sum > 700)
                        continue;
                    r += px[i];
                    gr += px[i + 1];
                    b += px[i + 2];
                    n++;
                }
                if (n)
                    section.style.setProperty("--tint", `rgb(${Math.round(r / n)} ${Math.round(gr / n)} ${Math.round(b / n)})`);
            }
            catch { /* gambar belum siap: biarkan warna bawaan */ }
        };
        if (img.complete && img.naturalWidth)
            apply();
        else
            img.addEventListener("load", apply, { once: true });
    }
    tintFrom(label);
    /* ---- keadaan putar ---- */
    function syncPlaying() {
        const on = !audio.paused;
        section.classList.toggle("is-playing", on);
        wrap.classList.toggle("is-playing", on);
        toggles.forEach(b => b.setAttribute("aria-label", on ? t("music.pause") : t("music.play")));
        if ("mediaSession" in navigator)
            navigator.mediaSession.playbackState = on ? "playing" : "paused";
    }
    audio.addEventListener("play", syncPlaying);
    audio.addEventListener("pause", syncPlaying);
    const play = () => audio.play().catch(() => syncPlaying());
    function toggle() { if (audio.paused)
        play();
    else
        audio.pause(); }
    /* ---- ganti lagu ---- */
    async function load(i, autoplay) {
        idx = (i + lagu.length) % lagu.length;
        const l = lagu[idx];
        errorEl.hidden = true;
        rows.forEach(r => r.setAttribute("aria-current", String(Number(r.dataset.i) === idx)));
        audio.src = l.audio;
        seek.value = "0";
        paintRange(seek, 0);
        cur.textContent = "0:00";
        dur.textContent = isFinite(lengths[idx]) ? clock(lengths[idx]) : "0:00";
        nowCover.src = l.sampul ?? "";
        nowTitle.textContent = l.judul;
        nowArtist.textContent = l.artis ?? "";
        openLink.href = openUrl(l);
        vinyl.setAttribute("aria-label", t("music.vinyl", { title: l.judul }));
        setMedia(l);
        if (autoplay)
            play();
        else
            syncPlaying();
        spin += 24; // piringan "terlempar" sedikit saat ganti lagu
        if (!reduce)
            await animate(label, { opacity: 0, scale: 0.9 }, { duration: 0.18 });
        label.src = l.sampul ?? "";
        tintFrom(label);
        if (!reduce)
            animate(label, { opacity: [0, 1], scale: [0.9, 1] }, { duration: 0.3 });
    }
    rows.forEach(r => r.addEventListener("click", () => {
        const i = Number(r.dataset.i);
        if (i === idx)
            toggle();
        else
            load(i, true);
    }));
    toggles.forEach(b => b.addEventListener("click", toggle));
    $('[data-act="next"]').addEventListener("click", () => load(idx + 1, !audio.paused));
    $('[data-act="prev"]').addEventListener("click", () => {
        if (audio.currentTime > 3)
            audio.currentTime = 0;
        else
            load(idx - 1, !audio.paused);
    });
    repeatBtn.addEventListener("click", () => {
        audio.loop = !audio.loop;
        repeatBtn.setAttribute("aria-pressed", String(audio.loop));
    });
    // lagu habis: lanjut ke lagu berikutnya, berhenti di akhir playlist
    audio.addEventListener("ended", () => {
        if (idx < lagu.length - 1)
            load(idx + 1, true);
        else
            load(0, false);
    });
    audio.addEventListener("error", () => { if (audio.getAttribute("src"))
        errorEl.hidden = false; });
    /* ---- progres & seek ---- */
    function paintRange(el, p) { el.style.setProperty("--p", `${p * 100}%`); }
    audio.addEventListener("loadedmetadata", () => {
        lengths[idx] = audio.duration;
        dur.textContent = clock(audio.duration);
    });
    audio.addEventListener("timeupdate", () => {
        if (seeking || !audio.duration)
            return;
        const p = audio.currentTime / audio.duration;
        seek.value = String(Math.round(p * 1000));
        paintRange(seek, p);
        cur.textContent = clock(audio.currentTime);
        vinyl.setAttribute("aria-valuenow", String(Math.round(p * 100)));
        vinyl.setAttribute("aria-valuetext", `${clock(audio.currentTime)} / ${clock(audio.duration)}`);
        if ("mediaSession" in navigator && navigator.mediaSession.setPositionState && isFinite(audio.duration)) {
            try {
                navigator.mediaSession.setPositionState({ duration: audio.duration, position: audio.currentTime, playbackRate: 1 });
            }
            catch { /* abaikan */ }
        }
    });
    seek.addEventListener("input", () => {
        seeking = true;
        const p = Number(seek.value) / 1000;
        paintRange(seek, p);
        if (audio.duration)
            cur.textContent = clock(p * audio.duration);
    });
    seek.addEventListener("change", () => {
        if (audio.duration)
            audio.currentTime = (Number(seek.value) / 1000) * audio.duration;
        seeking = false;
    });
    /* ---- volume (diingat di perangkat ini) ---- */
    const saved = Number(store.get("volume"));
    audio.volume = isFinite(saved) && store.get("volume") !== null ? Math.min(1, Math.max(0, saved)) : 0.8;
    vol.value = String(Math.round(audio.volume * 100));
    paintRange(vol, audio.volume);
    function syncVol() {
        const v = audio.muted ? 0 : audio.volume;
        vol.value = String(Math.round(v * 100));
        paintRange(vol, v);
        muteBtn.dataset.level = v === 0 ? "0" : v < 0.5 ? "1" : "2";
        muteBtn.setAttribute("aria-label", audio.muted || v === 0 ? t("music.unmute") : t("music.mute"));
    }
    vol.addEventListener("input", () => {
        audio.volume = Number(vol.value) / 100;
        audio.muted = audio.volume === 0;
        store.set("volume", String(audio.volume));
        syncVol();
    });
    muteBtn.addEventListener("click", () => {
        if (audio.muted || audio.volume === 0) {
            audio.muted = false;
            if (audio.volume === 0)
                audio.volume = 0.5;
        }
        else
            audio.muted = true;
        syncVol();
    });
    syncVol();
    /* ---- kontrol media OS (tombol keyboard media, layar kunci HP) ---- */
    function setMedia(l) {
        if (!("mediaSession" in navigator))
            return;
        const art = l.sampul ? [{ src: new URL(l.sampul, location.href).href, sizes: "640x640", type: "image/webp" }] : [];
        navigator.mediaSession.metadata = new MediaMetadata({ title: l.judul, artist: l.artis ?? "", album: l.album ?? "", artwork: art });
    }
    if ("mediaSession" in navigator) {
        setMedia(lagu[0]);
        const ms = navigator.mediaSession;
        ms.setActionHandler("play", () => play());
        ms.setActionHandler("pause", () => audio.pause());
        ms.setActionHandler("previoustrack", () => load(idx - 1, true));
        ms.setActionHandler("nexttrack", () => load(idx + 1, true));
        try {
            ms.setActionHandler("seekto", e => { if (e.seekTime != null)
                audio.currentTime = e.seekTime; });
        }
        catch { /* tidak didukung */ }
    }
    /* ---- piringan: berputar saat lagu jalan; diseret = menggulung lagu ---- */
    const SEC_PER_TURN = 4; // satu putaran penuh = 4 detik lagu
    let angle = 0, spin = 0, dragging = false, lastA = 0, lastT = 0;
    const BASE = 1.2; // derajat per frame saat lagu diputar
    const pointerAngle = (e) => {
        const r = vinyl.getBoundingClientRect();
        return (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI;
    };
    const scrub = (deg) => {
        if (!audio.duration)
            return;
        audio.currentTime = Math.min(audio.duration, Math.max(0, audio.currentTime + (deg / 360) * SEC_PER_TURN));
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
        spin = (d / Math.max(1, now - lastT)) * 16;
        angle += d;
        scrub(d);
        lastA = a;
        lastT = now;
    });
    const end = () => { dragging = false; vinyl.classList.remove("is-scratching"); };
    vinyl.addEventListener("pointerup", end);
    vinyl.addEventListener("pointercancel", end);
    // keyboard: panah kiri/kanan = mundur/maju 5 detik, spasi = putar/jeda
    vinyl.addEventListener("keydown", e => {
        if (e.key === "ArrowRight") {
            spin += 10;
            if (audio.duration)
                audio.currentTime = Math.min(audio.duration, audio.currentTime + 5);
            e.preventDefault();
        }
        if (e.key === "ArrowLeft") {
            spin -= 10;
            audio.currentTime = Math.max(0, audio.currentTime - 5);
            e.preventDefault();
        }
        if (e.key === " " || e.key === "Enter") {
            toggle();
            e.preventDefault();
        }
    });
    const frame = () => {
        if (!dragging) {
            const cruise = !audio.paused && !reduce ? BASE : 0;
            spin += (cruise - spin) * 0.04;
            angle += spin;
        }
        vinyl.style.transform = `rotate(${angle}deg)`;
        if (vinyl.isConnected)
            requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
}
