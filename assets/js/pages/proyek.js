// Halaman 05 — Proyek
import { esc, projectCard } from "../ui/components.js";
import { icon } from "../ui/icons.js";
import { projects } from "../core/selectors.js";
import { t } from "../core/i18n.js";

function setupGalleries(root, list) {
  const galleries = list.map(p => (Array.isArray(p.media) ? p.media.filter(m => m && m.src) : []));
  if (!galleries.some(g => g.length)) return;

  // ganti cuplikan utama saat thumbnail diklik
  root.addEventListener("click", e => {
    const thumb = e.target.closest("[data-thumb]");
    if (!thumb) return;
    const fig = thumb.closest("[data-gallery]");
    const gIdx = Number(fig.dataset.gallery);
    const i = Number(thumb.dataset.thumb);
    const item = galleries[gIdx]?.[i];
    if (!item) return;

    const shot = fig.querySelector("[data-open-lightbox]");
    const img = shot.querySelector("img");
    img.src = item.src;
    img.alt = item.alt || list[gIdx].judul;
    shot.classList.toggle("is-contain", item.fit === "contain");
    shot.classList.toggle("is-contain-dark", item.fit === "contain-dark");
    shot.dataset.idx = String(i);
    shot.setAttribute("aria-label", t("proj.preview.open", { alt: item.alt || list[gIdx].judul }));
    fig.querySelectorAll("[data-thumb]").forEach(btn => {
      btn.setAttribute("aria-pressed", String(Number(btn.dataset.thumb) === i));
    });
  });

  // lightbox ukuran penuh
  const dlg = document.createElement("dialog");
  dlg.className = "lightbox";
  dlg.innerHTML = `
    <div class="lightbox__bar">
      <p class="lightbox__caption" id="lb-caption"></p>
      <div class="lightbox__actions">
        <button class="round-btn" type="button" data-lb-prev aria-label="${esc(t("proj.lightbox.prev"))}">${icon.arrowLeft}</button>
        <button class="round-btn" type="button" data-lb-next aria-label="${esc(t("proj.lightbox.next"))}">${icon.arrow}</button>
        <button class="round-btn" type="button" data-lb-close aria-label="${esc(t("proj.lightbox.close"))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      </div>
    </div>
    <figure class="lightbox__frame">
      <img id="lb-img" src="" alt="" decoding="async">
    </figure>`;
  root.append(dlg);

  const lbImg = dlg.querySelector("#lb-img");
  const lbCaption = dlg.querySelector("#lb-caption");
  const lbPrev = dlg.querySelector("[data-lb-prev]");
  const lbNext = dlg.querySelector("[data-lb-next]");
  const lbClose = dlg.querySelector("[data-lb-close]");

  let activeGallery = [];
  let activeTitle = "";
  let activeIdx = 0;

  const show = () => {
    const item = activeGallery[activeIdx];
    if (!item) return;
    lbImg.src = item.src;
    lbImg.alt = item.alt || activeTitle;
    lbImg.classList.toggle("is-contain", item.fit === "contain");
    lbImg.classList.toggle("is-contain-dark", item.fit === "contain-dark");
    lbCaption.textContent = item.alt || activeTitle;
    const multi = activeGallery.length > 1;
    lbPrev.hidden = !multi;
    lbNext.hidden = !multi;
  };

  root.addEventListener("click", e => {
    const shot = e.target.closest("[data-open-lightbox]");
    if (!shot) return;
    const fig = shot.closest("[data-gallery]");
    const gIdx = Number(fig.dataset.gallery);
    activeGallery = galleries[gIdx] || [];
    activeTitle = list[gIdx]?.judul || "";
    activeIdx = Number(shot.dataset.idx) || 0;
    if (!activeGallery.length) return;
    show();
    dlg.showModal();
  });

  const step = delta => {
    if (activeGallery.length < 2) return;
    activeIdx = (activeIdx + delta + activeGallery.length) % activeGallery.length;
    show();
  };

  lbPrev.addEventListener("click", () => step(-1));
  lbNext.addEventListener("click", () => step(1));
  lbClose.addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft") step(-1);
    else if (e.key === "ArrowRight") step(1);
  });
}

export function render(data, root) {
  const list = projects(data);
  const github = (data.kontak || []).find(k => k.icon === "github");

  root.innerHTML = `
    <div class="projects" data-stagger="110">
      ${list.map((p, i) => projectCard(p, i)).join("")}
      ${github ? `
        <a class="card project project--more" href="${esc(github.url)}" target="_blank" rel="noopener noreferrer" data-tilt="4">
          <h2 class="project__title">${t("proj.more.title")}</h2>
          <p class="project__desc">${t("proj.more.desc")}</p>
          <span class="project__more">${esc(github.label)} ${icon.arrowUpRight}</span>
        </a>` : ""}
    </div>`;

  setupGalleries(root, list);
}
